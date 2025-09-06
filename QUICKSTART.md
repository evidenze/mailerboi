# Quick Start Guide

Get up and running with Mailerboi in 5 minutes!

## Installation

```bash
npm install mailerboi
```

## Basic Setup

### 1. Add to your NestJS module

#### Option A: SMTP Configuration
```typescript
// app.module.ts
import { Module } from '@nestjs/common';
import { MailerboiModule } from 'mailerboi';

@Module({
  imports: [
    MailerboiModule.forRoot({
      transports: {
        host: 'smtp.gmail.com',
        port: 587,
        secure: false,
        auth: {
          user: 'your-email@gmail.com',
          pass: 'your-app-password', // Use app password, not regular password
        },
      },
      defaults: {
        from: '"Your App" <noreply@yourapp.com>',
      },
    }),
  ],
})
export class AppModule {}
```

#### Option B: API Configuration (Recommended)
```typescript
// app.module.ts
import { Module } from '@nestjs/common';
import { MailerboiModule } from 'mailerboi';

@Module({
  imports: [
    MailerboiModule.forRoot({
      transports: {
        type: 'api',
        provider: 'zeptomail', // or 'mailtrap', 'sendgrid', 'mailgun', 'postmark'
        apiKey: process.env.ZEPTOMAIL_API_KEY,
      },
      defaults: {
        from: '"Your App" <noreply@yourapp.com>',
      },
    }),
  ],
})
export class AppModule {}
```

### 2. Initialize templates

```bash
npx mailerboi init
```

This creates a `templates/` directory with sample templates.

### 3. Send your first email

```typescript
// any.service.ts
import { Injectable } from '@nestjs/common';
import { MailerboiService } from 'mailerboi';

@Injectable()
export class UserService {
  constructor(private readonly mailerService: MailerboiService) {}

  async sendWelcomeEmail(user: { email: string; name: string }) {
    await this.mailerService.sendEmail({
      to: user.email,
      template: 'welcome',
      context: {
        userName: user.name,
        loginUrl: 'https://yourapp.com/login',
      },
    });
  }
}
```

## Environment Configuration

Create a `.env` file:

### For SMTP:
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
FROM_EMAIL="Your App" <noreply@yourapp.com>
```

### For API Transports (Recommended):
```env
# Choose one provider
ZEPTOMAIL_API_KEY=your_zeptomail_api_key
# MAILTRAP_API_KEY=your_mailtrap_api_key
# SENDGRID_API_KEY=your_sendgrid_api_key
# MAILGUN_API_KEY=your_mailgun_api_key
# MAILGUN_DOMAIN=your_mailgun_domain
# POSTMARK_API_KEY=your_postmark_api_key

FROM_EMAIL="Your App" <noreply@yourapp.com>
```

Update your module:

### SMTP with ConfigService:
```typescript
import { ConfigModule, ConfigService } from '@nestjs/config';

@Module({
  imports: [
    ConfigModule.forRoot(),
    MailerboiModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        transports: {
          host: configService.get('SMTP_HOST'),
          port: configService.get('SMTP_PORT'),
          auth: {
            user: configService.get('SMTP_USER'),
            pass: configService.get('SMTP_PASS'),
          },
        },
        defaults: {
          from: configService.get('FROM_EMAIL'),
        },
      }),
      inject: [ConfigService],
    }),
  ],
})
export class AppModule {}
```

### API Transport with ConfigService:
```typescript
import { ConfigModule, ConfigService } from '@nestjs/config';

@Module({
  imports: [
    ConfigModule.forRoot(),
    MailerboiModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        transports: {
          type: 'api',
          provider: 'zeptomail',
          apiKey: configService.get('ZEPTOMAIL_API_KEY'),
        },
        defaults: {
          from: configService.get('FROM_EMAIL'),
        },
      }),
      inject: [ConfigService],
    }),
  ],
})
export class AppModule {}
```

## Generate Custom Templates

```bash
# List available template types
npx mailerboi list

# Generate a custom welcome email
npx mailerboi generate welcome --name custom-welcome

# Generate with custom context
npx mailerboi generate newsletter --name monthly-update
```

## Common Use Cases

### Password Reset Email

```typescript
async sendPasswordReset(email: string, resetToken: string) {
  await this.mailerService.sendEmail({
    to: email,
    template: 'password-reset',
    context: {
      resetUrl: `https://yourapp.com/reset-password?token=${resetToken}`,
      expiresIn: '24 hours',
    },
  });
}
```

### Order Confirmation

```typescript
async sendOrderConfirmation(order: Order) {
  await this.mailerService.sendEmail({
    to: order.customerEmail,
    template: 'order-confirmation',
    context: {
      orderNumber: order.id,
      customerName: order.customerName,
      items: order.items,
      total: order.total,
      trackingUrl: order.trackingUrl,
    },
  });
}
```

### Newsletter

```typescript
async sendNewsletter(subscribers: string[], content: any) {
  await this.mailerService.sendBatchEmails({
    template: 'newsletter',
    recipients: subscribers.map(email => ({ to: email })),
    context: {
      title: content.title,
      articles: content.articles,
      unsubscribeUrl: 'https://yourapp.com/unsubscribe',
    },
  });
}
```

## Development Tips

### Enable Preview Mode

```typescript
MailerboiModule.forRoot({
  // ... other config
  preview: true, // Emails will be logged instead of sent
});
```

### Custom Context Variables

```typescript
MailerboiModule.forRoot({
  // ... other config
  globalContext: {
    appName: 'Your App',
    supportEmail: 'support@yourapp.com',
    currentYear: new Date().getFullYear(),
  },
});
```

### Test Email Configuration

```typescript
// test-email.service.ts
@Injectable()
export class TestEmailService {
  constructor(private readonly mailerService: MailerboiService) {}

  async testConnection() {
    const isConnected = await this.mailerService.testConnection();
    console.log('Email connection:', isConnected ? 'OK' : 'Failed');
    return isConnected;
  }
}
```

## Template Customization

### Basic Template Structure

```handlebars
<!-- templates/welcome/html.hbs -->
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Welcome to {{appName}}</title>
  {{> email-styles}}
</head>
<body>
  <div class="email-container">
    <h1>Welcome {{userName}}!</h1>
    <p>Thank you for joining {{appName}}.</p>
    <a href="{{loginUrl}}" class="button">Get Started</a>
  </div>
</body>
</html>
```

### Using Handlebars Helpers

```handlebars
<!-- Format dates -->
<p>Joined on {{formatDate joinedAt "MMMM Do, YYYY"}}</p>

<!-- Conditional content -->
{{#if isPremium}}
  <p>Welcome to Premium!</p>
{{else}}
  <p><a href="{{upgradeUrl}}">Upgrade to Premium</a></p>
{{/if}}

<!-- Loops -->
{{#each items}}
  <div class="item">
    <h3>{{this.name}}</h3>
    <p>{{this.description}}</p>
  </div>
{{/each}}
```

## Production Checklist

- [ ] Use environment variables for SMTP credentials
- [ ] Enable template caching (`cache: true`)
- [ ] Set up connection pooling
- [ ] Configure retry logic
- [ ] Set up logging and monitoring
- [ ] Test with multiple email clients
- [ ] Configure rate limiting
- [ ] Set up backup SMTP provider

## Troubleshooting

### Common Issues

**Authentication failed:**
- Use app passwords for Gmail
- Check SMTP credentials
- Verify 2FA settings

**Template not found:**
- Run `npx mailerboi init` to create templates
- Check template directory path
- Verify file permissions

**Connection timeout:**
- Check firewall settings
- Verify SMTP server and port
- Test network connectivity

### Debug Mode

```typescript
MailerboiModule.forRoot({
  // ... other config
  preview: true, // See email content in logs
});
```

## Next Steps

- Read the [full documentation](./README.md)
- Check out [deployment guide](./DEPLOYMENT.md)
- Explore [template customization](./docs/templates.md)
- See [migration guides](./docs/migration.md)

## Support

- 📖 [Documentation](./README.md)
- 🐛 [Report Issues](https://github.com/evidenze/mailerboi/issues)
- 💬 [Discussions](https://github.com/evidenze/mailerboi/discussions)
- 📧 [Email Support](mailto:support@yourorg.com)

---

**Happy emailing! 📧✨**
