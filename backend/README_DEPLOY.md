Production deployment checklist

1) Backend (Laravel)
- Copy .env.example to .env and configure:
  - APP_ENV=production, APP_DEBUG=false, APP_URL=https://your-backend-domain.com
  - DB_* credentials
  - MAIL_* settings
  - CORS_ALLOWED_ORIGINS=https://your-frontend-domain.com
- Install dependencies and optimize:
  composer install --no-dev --optimize-autoloader
  php artisan key:generate
  php artisan migrate --force
  php artisan storage:link
  php artisan optimize
- Web server root should point to backend/public

2) Frontend (React)
- In frontend/public/config.js set:
  window.__API_BASE__ = 'https://your-backend-domain.com';
  window.__PUBLIC_BASE__ = 'https://your-backend-domain.com';
- Build and deploy frontend/build to your static hosting or a vhost serving build directory

3) Nginx sample (single domain)
location /api/ { proxy_pass http://127.0.0.1:8000/api/; }
location /storage/ { alias /var/www/backend/storage/app/public/; }


