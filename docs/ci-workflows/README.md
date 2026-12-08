# CI workflows (ready to activate)

Workflow files live here because the current GitHub OAuth token does not have
the `workflow` scope required to push `.github/workflows/*`.

## Activate

1. Create `.github/workflows/` in the repository.
2. Copy these files into it:
   - `quality.yml` — Pint, Prettier, ESLint, TypeScript
   - `tests.yml` — PHP tests on PostgreSQL + Redis, plus asset build
   - `realtime.yml` — Rust `cargo test` + release build
3. Commit **only** `.github/workflows/*` with a token that has `workflow` scope
   (or add the files through the GitHub web UI).

`tests.yml` runs the suite against **PostgreSQL 16 + Redis 7**, not SQLite.
This is deliberate: tenant scoping, row locks, partial unique indexes, and
`jsonb` columns behave differently on PostgreSQL.

## Local equivalents

```bash
# quality
vendor/bin/pint --test
npm run format:check
npx eslint .
npx tsc --noEmit
npm run build

# tests against PostgreSQL + Redis (Docker Desktop)
docker compose up -d postgres redis

DB_CONNECTION=pgsql \
DB_HOST=127.0.0.1 \
DB_PORT=5432 \
DB_DATABASE=ventra_test \
DB_USERNAME=ventra \
DB_PASSWORD=ventra \
php artisan test

# rust gateway
cd rust-gateway && cargo test
```

If port 5432 is already used by another local service, set
`POSTGRES_PORT=5435` before `docker compose up` and use the same port in
`DB_PORT`.
