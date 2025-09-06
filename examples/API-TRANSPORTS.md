# API Transport Examples

Mailerboi now supports sending emails via HTTP APIs in addition to traditional SMTP. This enables you to use popular email service providers that offer RESTful APIs.

## Supported API Providers

- **ZeptoMail** - Zoho's transactional email service
- **Mailtrap** - Email testing and delivery service
- **SendGrid** - Twilio SendGrid email API
- **Mailgun** - Email automation service
- **Postmark** - Fast email delivery

## Environment Variables

Create a `.env` file with your API credentials:

```env
# ZeptoMail
ZEPTOMAIL_API_KEY=your_zeptomail_api_key
ZEPTOMAIL_DOMAIN=your_domain

# Mailtrap
MAILTRAP_API_KEY=your_mailtrap_api_key

# SendGrid
SENDGRID_API_KEY=your_sendgrid_api_key

# Mailgun
MAILGUN_API_KEY=your_mailgun_api_key
MAILGUN_DOMAIN=your_mailgun_domain
MAILGUN_REGION=us # or 'eu'

# Postmark
POSTMARK_API_KEY=your_postmark_api_key

# Traditional SMTP (still supported)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password

# Common settings
FROM_EMAIL="Your App" <noreply@yourapp.com>
APP_NAME=Your Application
APP_URL=https://yourapp.com
```

## Configuration Examples

### Single API Transport

```typescript
MailerboiModule.forRoot({
  transports: {
    type: 'api',
    provider: 'zeptomail',
    apiKey: process.env.ZEPTOMAIL_API_KEY,
  },
  defaults: {
    from: process.env.FROM_EMAIL,
  },
});
```

### Multiple Transports with Fallback

```typescript
MailerboiModule.forRoot({
  transports: [
    // Primary: ZeptoMail API
    {
      type: 'api',
      name: 'primary',
      provider: 'zeptomail',
      apiKey: process.env.ZEPTOMAIL_API_KEY,
    },
    // Backup: SMTP
    {
      type: 'smtp',
      name: 'backup',
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT),
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    },
  ],
  defaults: {
    from: process.env.FROM_EMAIL,
  },
});
```

### Using with ConfigService

```typescript
MailerboiModule.forRootAsync({
  imports: [ConfigModule],
  useFactory: async (configService: ConfigService) => ({
    transports: [
      {
        type: 'api',
        provider: 'mailtrap',
        apiKey: configService.get('MAILTRAP_API_KEY'),
      },
    ],
    defaults: {
      from: configService.get('FROM_EMAIL'),
    },
  }),
  inject: [ConfigService],
});
```

## Sending Emails

The API is identical regardless of transport type:

```typescript
@Injectable()
export class EmailService {
  constructor(private readonly mailerService: MailerboiService) {}

  async sendWelcomeEmail(user: { email: string; name: string }) {
    // This will use the default API transport
    await this.mailerService.sendEmail({
      to: user.email,
      subject: 'Welcome to our app!',
      template: 'welcome',
      context: {
        userName: user.name,
      },
    });
  }

  async sendWithSpecificTransport(email: string) {
    // Specify which transport to use
    await this.mailerService.sendEmail({
      to: email,
      subject: 'Test email',
      html: '<h1>Hello from specific transport!</h1>',
      transport: 'mailtrap', // Use specific transport
    });
  }
}
```

## Provider-Specific Features

### ZeptoMail

```typescript
{
  type: 'api',
  provider: 'zeptomail',
  apiKey: 'your_api_key',
  credentials: {
    domain: 'your_mail_agent_id', // Optional
  },
  // Automatic click and open tracking enabled
}
```

### Mailtrap

```typescript
{
  type: 'api',
  provider: 'mailtrap',
  apiKey: 'your_api_key',
  // Good for testing and development
}
```

### SendGrid

```typescript
{
  type: 'api',
  provider: 'sendgrid',
  apiKey: 'your_api_key',
  // Automatic click and open tracking enabled
}
```

### Mailgun

```typescript
{
  type: 'api',
  provider: 'mailgun',
  apiKey: 'your_api_key',
  credentials: {
    domain: 'your_domain.com', // Required
    region: 'us', // 'us' or 'eu'
  },
}
```

### Postmark

```typescript
{
  type: 'api',
  provider: 'postmark',
  apiKey: 'your_server_token',
  // Automatic click and open tracking enabled
}
```

## Testing Connections

You can test API connections just like SMTP:

```typescript
// Test default transport
const isConnected = await this.mailerService.testConnection();

// Test specific transport
const isZeptoConnected = await this.mailerService.testConnection('zeptomail');
```

## Error Handling

API transports provide detailed error information:

```typescript
const result = await this.mailerService.sendEmail({
  to: 'user@example.com',
  subject: 'Test',
  html: '<p>Hello</p>',
});

if (!result.success) {
  console.error('Email failed:', result.error);
  console.log('Transport used:', result.transport);
}
```

## Production Considerations

### Rate Limiting

API providers have different rate limits:

- **ZeptoMail**: 10,000 emails/hour (free tier)
- **Mailtrap**: 1,000 emails/month (free tier)
- **SendGrid**: 100 emails/day (free tier)
- **Mailgun**: 5,000 emails/month (free tier)
- **Postmark**: 100 emails/month (free tier)

Configure retry settings:

```typescript
MailerboiModule.forRoot({
  transports: {
    type: 'api',
    provider: 'sendgrid',
    apiKey: process.env.SENDGRID_API_KEY,
    timeout: 30000,
    retries: 3,
  },
  retry: {
    attempts: 3,
    delay: 1000,
  },
});
```

### Security

- Store API keys in environment variables
- Use different keys for development/production
- Rotate API keys regularly
- Monitor usage and logs

### Monitoring

```typescript
// Log API responses
const result = await this.mailerService.sendEmail(options);
console.log('API Response:', result.response);
console.log('Message ID:', result.messageId);
```

## Migration from SMTP

To migrate from SMTP to API:

1. **Choose a provider** and get API credentials
2. **Update configuration** to use API transport
3. **Test thoroughly** in development
4. **Monitor** delivery rates and errors
5. **Keep SMTP as backup** during transition

```typescript
// Before (SMTP only)
MailerboiModule.forRoot({
  transports: {
    host: 'smtp.gmail.com',
    port: 587,
    auth: { user: '...', pass: '...' },
  },
});

// After (API with SMTP backup)
MailerboiModule.forRoot({
  transports: [
    {
      type: 'api',
      name: 'primary',
      provider: 'sendgrid',
      apiKey: process.env.SENDGRID_API_KEY,
    },
    {
      type: 'smtp',
      name: 'backup',
      host: 'smtp.gmail.com',
      port: 587,
      auth: { user: '...', pass: '...' },
    },
  ],
});
```

## Benefits of API Transports

- **Better deliverability** with specialized providers
- **Detailed analytics** and tracking
- **Higher sending limits** compared to SMTP
- **Built-in features** like click/open tracking
- **Faster delivery** via HTTP vs SMTP protocol
- **Better error handling** with detailed API responses
