# CI workflows (ready to activate)

Workflow files live here because the current GitHub OAuth token does not have
the `workflow` scope required to push `.github/workflows/*`.

## Activate

1. Create `.github/workflows/` in the repository.
2. Copy these files into it:
   - `quality.yml` — Pint, Prettier, ESLint, TypeScript
   - `tests.yml` — PHP tests + asset build
   - `realtime.yml` — Rust `cargo test` + release build
3. Commit **only** `.github/workflows/*` with a token that has `workflow` scope
   (or add the files through the GitHub web UI).

The workflows are configured for:
- push to `main`
- every pull request

## Local equivalents

```bash
vendor/bin/pint --test
npm run format:check
npx eslint .
npx tsc --noEmit
npm run build
php artisan test
cd rust-gateway && cargo test
```

All of the above pass locally as of 5 December 2026.
