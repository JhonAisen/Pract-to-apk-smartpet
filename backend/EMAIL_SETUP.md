# Email Configuration Guide

## Overview
The Smart Pet ID System now includes email verification functionality. Users must verify their email address before they can log in.

## Email Configuration

### 1. Update .env file
Add the following email configuration to your `.env` file:

```env
# Email Configuration
MAIL_MAILER=smtp
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=your-email@gmail.com
MAIL_PASSWORD=your-app-password
MAIL_ENCRYPTION=tls
MAIL_FROM_ADDRESS=your-email@gmail.com
MAIL_FROM_NAME="Smart Pet ID System"

# Frontend URL for email verification links
FRONTEND_URL=http://localhost:3000
```

### 2. Gmail Setup (Recommended for Development)
1. Enable 2-Factor Authentication on your Gmail account
2. Generate an App Password:
   - Go to Google Account settings
   - Security → 2-Step Verification → App passwords
   - Generate a new app password for "Mail"
3. Use the generated password in `MAIL_PASSWORD`

### 3. Alternative Email Services

#### Mailtrap (Testing)
```env
MAIL_MAILER=smtp
MAIL_HOST=smtp.mailtrap.io
MAIL_PORT=2525
MAIL_USERNAME=your-mailtrap-username
MAIL_PASSWORD=your-mailtrap-password
MAIL_ENCRYPTION=tls
```

#### SendGrid
```env
MAIL_MAILER=smtp
MAIL_HOST=smtp.sendgrid.net
MAIL_PORT=587
MAIL_USERNAME=apikey
MAIL_PASSWORD=your-sendgrid-api-key
MAIL_ENCRYPTION=tls
```

### 4. Log Driver (Development Only)
For development without sending actual emails:
```env
MAIL_MAILER=log
```
This will log emails to `storage/logs/laravel.log` instead of sending them.

## Testing Email Verification

### 1. Check Email Logs
If using the log driver, check `storage/logs/laravel.log` for email content.

### 2. Verify Routes
- Email verification: `GET /api/auth/verify/{id}/{hash}`
- Resend verification: `POST /api/auth/resend-verification`
- Check verification status: `GET /api/auth/check-verification`

### 3. Frontend Routes
- Verification page: `/verify-email`
- Verification with link: `/verify-email/{id}/{hash}`

## Email Templates

The system uses Laravel's built-in email verification templates. You can customize them by publishing the vendor files:

```bash
php artisan vendor:publish --tag=laravel-notifications
```

## Troubleshooting

### Common Issues

1. **"Connection refused" error**
   - Check your SMTP settings
   - Verify port and encryption settings
   - Ensure firewall allows SMTP traffic

2. **"Authentication failed" error**
   - Verify username and password
   - For Gmail, ensure you're using an App Password, not your regular password

3. **Emails not sending**
   - Check `storage/logs/laravel.log` for errors
   - Verify MAIL_FROM_ADDRESS is set correctly
   - Test with log driver first

### Debug Mode
Enable debug mode in `.env`:
```env
APP_DEBUG=true
MAIL_MAILER=log
```

This will show detailed error messages and log emails instead of sending them.

## Production Considerations

1. **Use a reliable email service** (SendGrid, Mailgun, Amazon SES)
2. **Set up email queues** for better performance
3. **Monitor email delivery rates**
4. **Implement email templates** for better branding
5. **Set up email verification expiration** (currently 60 minutes)

## Queue Setup (Optional)

For better performance, set up queues for email sending:

```env
QUEUE_CONNECTION=database
```

Then run:
```bash
php artisan queue:table
php artisan migrate
php artisan queue:work
```
