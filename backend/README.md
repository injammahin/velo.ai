# Fresh Laravel 13 Project

A clean skeleton application for **Laravel 13** (requires **PHP 8.3+**).

## Quick Setup

```bash
# 1. Install PHP dependencies
composer install

# 2. Create environment file & generate application key
cp .env.example .env
php artisan key:generate

# 3. Create SQLite database & run migrations
touch database/database.sqlite
php artisan migrate

# 4. Install frontend dependencies & build assets
npm install
npm run build

# 5. Start the local development server
php artisan serve
```

Or run the one-line Composer setup script:

```bash
composer run setup
```
