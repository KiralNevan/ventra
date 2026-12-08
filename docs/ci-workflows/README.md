# CI workflows

Workflows sekarang aktif di `.github/workflows/`:

- `quality.yml` — Pint, Prettier, ESLint, TypeScript.
- `tests.yml` — PHP tests di **PostgreSQL 16 + Redis 7**, plus asset build.
- `realtime.yml` — Rust `cargo test` + release build.

Trigger: push ke `main` dan setiap pull request.

Catatan: workflow meng-set `APP_ENV=testing` sebelum `composer install`, agar
`package:discover` tidak memicu guard konfigurasi production.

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

Jika port 5432 dipakai service lokal lain, set `POSTGRES_PORT=5435` sebelum
`docker compose up` dan pakai port yang sama di `DB_PORT`.
