#!/bin/sh

set -e

if [ -z "${APP_KEY:-}" ]; then
    echo "APP_KEY wajib di-set di environment production." >&2
    exit 1
fi

mkdir -p \
    storage/app/public \
    storage/framework/cache/data \
    storage/framework/sessions \
    storage/framework/views \
    storage/logs \
    bootstrap/cache

chown -R www-data:www-data storage bootstrap/cache

if [ ! -L public/storage ]; then
    php artisan storage:link >/dev/null 2>&1 || true
fi

# Manifest package dibuat saat runtime agar memakai environment produksi
# yang sebenarnya (build stage tidak punya secret produksi).
php artisan package:discover --ansi

# Cache konfigurasi hanya jika diminta. Default staging: biarkan Laravel
# membaca environment saat runtime agar perubahan env tidak perlu rebuild.
if [ "${APP_OPTIMIZE:-false}" = "true" ]; then
    php artisan config:cache
    php artisan route:cache
    php artisan view:cache
fi

exec supervisord -c /etc/supervisord.conf
