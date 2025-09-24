# Admin Setup Guide

## Problem
The admin dashboard is getting 403 Forbidden errors because there's no admin user in the system.

## Solution

### Option 1: Run Database Seeder (Recommended)
```bash
cd backend
php artisan db:seed
```

This will create an admin user with:
- Email: `admin@example.com`
- Password: `admin123`
- Role: `admin`

### Option 2: Use Artisan Command
```bash
cd backend
php artisan admin:create admin@example.com your_password --name="Admin User"
```

### Option 3: Manual Database Update
If you already have a user account, you can manually update their role in the database:

```sql
UPDATE users SET role = 'admin', is_verified = 1 WHERE email = 'your_email@example.com';
```

## Login Steps
1. Go to the login page
2. Use the admin credentials:
   - Email: `admin@example.com`
   - Password: `admin123`
3. You should now be able to access the admin dashboard

## Debugging
If you're still getting 403 errors, check the Laravel logs:
```bash
cd backend
tail -f storage/logs/laravel.log
```

The admin middleware now includes detailed logging to help identify authentication issues.

## Security Note
Remember to change the default admin password after first login!


