use std::{
    convert::Infallible,
    env,
    time::{Duration, SystemTime, UNIX_EPOCH},
};

use async_stream::stream;
use axum::{
    extract::{Path, Query, State},
    http::{header, HeaderMap, HeaderName, HeaderValue, Method, StatusCode},
    response::{
        sse::{Event, KeepAlive, Sse},
        IntoResponse,
    },
    routing::{get, post},
    Json, Router,
};
use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine};
use futures::StreamExt;
use hmac::{Hmac, Mac};
use serde::{Deserialize, Serialize};
use sha2::Sha256;
use tokio::sync::broadcast;
use tower_http::cors::CorsLayer;
use tracing::{error, info, warn};

type HmacSha256 = Hmac<Sha256>;

#[derive(Clone)]
struct AppState {
    publisher: broadcast::Sender<GatewayEvent>,
    secret: String,
    redis_enabled: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
struct GatewayEvent {
    project_id: String,
    #[serde(default = "default_event_name")]
    event: String,
    data: serde_json::Value,
}

fn default_event_name() -> String {
    "snapshot".to_string()
}

#[derive(Debug, Deserialize)]
struct StreamQuery {
    token: String,
}

#[derive(Debug, Deserialize)]
struct TokenPayload {
    project_id: String,
    exp: u64,
}

#[derive(Debug, Deserialize)]
struct PublishBody {
    project_id: String,
    #[serde(default = "default_event_name")]
    event: String,
    data: serde_json::Value,
}

#[derive(Debug, Serialize)]
struct Health {
    status: &'static str,
    redis: bool,
    subscribers: usize,
}

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    dotenvy::dotenv().ok();

    tracing_subscriber::fmt()
        .with_env_filter(
            env::var("RUST_LOG").unwrap_or_else(|_| "ravlo_realtime=info,tower_http=info".to_string()),
        )
        .init();

    let secret = env::var("REALTIME_SECRET")
        .expect("REALTIME_SECRET wajib di-set; jangan memakai secret default");
    let bind = env::var("REALTIME_BIND").unwrap_or_else(|_| "0.0.0.0:8081".to_string());
    let redis_url = env::var("REDIS_URL").ok().filter(|value| !value.trim().is_empty());
    let cors_origin = env::var("REALTIME_CORS_ORIGIN")
        .unwrap_or_else(|_| "http://localhost:8000".to_string());

    let (publisher, _) = broadcast::channel(512);

    if let Some(url) = redis_url.clone() {
        let sender = publisher.clone();

        tokio::spawn(async move {
            subscribe_redis(url, sender).await;
        });

        info!("Redis subscriber enabled");
    } else {
        warn!("REDIS_URL is empty; running in in-memory/dev mode");
    }

    let origin = cors_origin
        .parse::<HeaderValue>()
        .unwrap_or_else(|_| HeaderValue::from_static("http://localhost:8000"));

    let cors = CorsLayer::new()
        .allow_origin(origin)
        .allow_methods([Method::GET, Method::POST])
        .allow_headers([
            header::CONTENT_TYPE,
            header::AUTHORIZATION,
            HeaderName::from_static("x-realtime-secret"),
        ]);

    let state = AppState {
        publisher,
        secret: secret.clone(),
        redis_enabled: redis_url.is_some(),
    };

    let app = Router::new()
        .route("/health", get(health))
        .route("/stream/{project_id}", get(stream_project))
        .route("/publish", post(publish_dev))
        .with_state(state)
        .layer(cors)
        .layer(tower_http::trace::TraceLayer::new_for_http());

    let listener = tokio::net::TcpListener::bind(&bind).await?;
    let addr = listener.local_addr()?;
    info!("Ravlo realtime gateway listening on {}", addr);

    axum::serve(listener, app).await?;

    Ok(())
}

async fn health(State(state): State<AppState>) -> Json<Health> {
    Json(Health {
        status: "ok",
        redis: state.redis_enabled,
        subscribers: state.publisher.receiver_count(),
    })
}

async fn stream_project(
    Path(project_id): Path<String>,
    Query(query): Query<StreamQuery>,
    State(state): State<AppState>,
) -> Result<Sse<impl futures::Stream<Item = Result<Event, Infallible>>>, (StatusCode, String)> {
    verify_token(&query.token, &state.secret, &project_id)
        .map_err(|message| (StatusCode::UNAUTHORIZED, message.to_string()))?;

    let mut receiver = state.publisher.subscribe();
    let stream = stream! {
        yield Ok(Event::default().event("connected").data("{}"));

        let mut heartbeat = tokio::time::interval(Duration::from_secs(15));
        heartbeat.tick().await;

        loop {
            tokio::select! {
                _ = heartbeat.tick() => {
                    yield Ok(Event::default().comment("heartbeat"));
                }
                message = receiver.recv() => {
                    match message {
                        Ok(event) if event.project_id == project_id => {
                            let payload = serde_json::to_string(&event.data).unwrap_or_else(|_| "{}".to_string());
                            let mut sse = Event::default().event(event.event).data(payload);

                            if let Some(version) = event.data.get("version").and_then(|value| value.as_u64()) {
                                sse = sse.id(version.to_string());
                            }

                            yield Ok(sse);
                        }
                        Ok(_) => continue,
                        Err(broadcast::error::RecvError::Lagged(skipped)) => {
                            warn!(skipped, "SSE receiver lagged");
                            continue;
                        }
                        Err(broadcast::error::RecvError::Closed) => break,
                    }
                }
            }
        }
    };

    Ok(Sse::new(stream).keep_alive(KeepAlive::default()))
}

async fn publish_dev(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<PublishBody>,
) -> impl IntoResponse {
    let authorized = headers
        .get("x-realtime-secret")
        .and_then(|value| value.to_str().ok())
        .map(|value| value == state.secret)
        .unwrap_or(false);

    if !authorized {
        return StatusCode::UNAUTHORIZED.into_response();
    }

    let _ = state.publisher.send(GatewayEvent {
        project_id: body.project_id,
        event: body.event,
        data: body.data,
    });

    StatusCode::ACCEPTED.into_response()
}

fn verify_token(token: &str, secret: &str, project_id: &str) -> Result<(), &'static str> {
    let (payload_encoded, signature_encoded) = token.split_once('.').ok_or("token is malformed")?;

    let mut mac = HmacSha256::new_from_slice(secret.as_bytes()).map_err(|_| "invalid secret")?;
    mac.update(payload_encoded.as_bytes());

    let signature = URL_SAFE_NO_PAD
        .decode(signature_encoded)
        .map_err(|_| "signature is not base64url")?;

    mac.verify_slice(&signature)
        .map_err(|_| "signature mismatch")?;

    let payload_bytes = URL_SAFE_NO_PAD
        .decode(payload_encoded)
        .map_err(|_| "payload is not base64url")?;

    let payload: TokenPayload =
        serde_json::from_slice(&payload_bytes).map_err(|_| "payload is not valid JSON")?;

    if payload.project_id != project_id {
        return Err("token is for another project");
    }

    let now = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_err(|_| "clock error")?
        .as_secs();

    if payload.exp < now {
        return Err("token expired");
    }

    Ok(())
}

async fn subscribe_redis(url: String, sender: broadcast::Sender<GatewayEvent>) {
    loop {
        match redis::Client::open(url.clone()) {
            Ok(client) => match client.get_async_pubsub().await {
                Ok(mut pubsub) => {
                    if let Err(exception) = pubsub.subscribe("ravlo:events").await {
                        error!(?exception, "Redis subscribe failed");
                        tokio::time::sleep(Duration::from_secs(5)).await;
                        continue;
                    }

                    info!("Subscribed to ravlo:events");

                    let mut messages = pubsub.on_message();

                    while let Some(message) = messages.next().await {
                        let payload: String = match message.get_payload() {
                            Ok(payload) => payload,
                            Err(exception) => {
                                warn!(?exception, "Redis payload is not a string");
                                continue;
                            }
                        };

                        match serde_json::from_str::<GatewayEvent>(&payload) {
                            Ok(event) => {
                                let _ = sender.send(event);
                            }
                            Err(exception) => {
                                warn!(?exception, "Ignoring malformed realtime payload");
                            }
                        }
                    }

                    warn!("Redis pubsub stream ended; reconnecting");
                }
                Err(exception) => {
                    error!(?exception, "Redis pubsub connection failed");
                }
            },
            Err(exception) => {
                error!(?exception, "Redis URL is invalid");
            }
        }

        tokio::time::sleep(Duration::from_secs(5)).await;
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sign(payload_encoded: &str, secret: &str) -> String {
        let mut mac = HmacSha256::new_from_slice(secret.as_bytes()).unwrap();
        mac.update(payload_encoded.as_bytes());
        URL_SAFE_NO_PAD.encode(mac.finalize().into_bytes())
    }

    #[test]
    fn accepts_valid_token_and_rejects_wrong_project() {
        let secret = "test-secret";
        let now = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap()
            .as_secs();
        let payload = serde_json::json!({ "project_id": "project-1", "exp": now + 60 });
        let payload_encoded = URL_SAFE_NO_PAD.encode(serde_json::to_vec(&payload).unwrap());
        let token = format!("{payload_encoded}.{}", sign(&payload_encoded, secret));

        assert!(verify_token(&token, secret, "project-1").is_ok());
        assert!(verify_token(&token, secret, "project-2").is_err());
    }

    #[test]
    fn rejects_expired_token() {
        let secret = "test-secret";
        let payload = serde_json::json!({ "project_id": "project-1", "exp": 1 });
        let payload_encoded = URL_SAFE_NO_PAD.encode(serde_json::to_vec(&payload).unwrap());
        let token = format!("{payload_encoded}.{}", sign(&payload_encoded, secret));

        assert!(verify_token(&token, secret, "project-1").is_err());
    }
}
