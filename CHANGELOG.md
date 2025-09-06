# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.0] - 2024-01-16

### Added

#### API Transport Support
- **HTTP API Transports** - Send emails via REST APIs instead of SMTP for better deliverability
- **ZeptoMail Integration** - Zoho's transactional email service with automatic tracking
- **Mailtrap Integration** - Email testing and delivery service
- **SendGrid API Integration** - Twilio SendGrid REST API support
- **Mailgun API Integration** - Email automation service with regional support
- **Postmark Integration** - Fast email delivery service
- **Mixed Transport Support** - Combine SMTP and API transports in the same configuration
- **Automatic Fallback** - Use multiple transports with primary/backup configuration

#### Enhanced Configuration Options
- **Transport Type Detection** - Automatic handling of SMTP vs API transports
- **Provider-Specific Features** - Click tracking, open tracking, and analytics
- **Regional API Support** - Mailgun EU/US region configuration
- **Flexible Authentication** - Support for API keys, tokens, and domain-specific credentials

#### Developer Experience
- **Updated Documentation** - Comprehensive guides for API transport setup
- **Environment Examples** - Ready-to-use .env configurations for all providers
- **CLI Examples** - Updated init command with API transport examples
- **TypeScript Support** - Full type definitions for all API transport options

#### Dependencies
- **axios** (^1.6.2) - HTTP client for API transports
- **form-data** (^4.0.0) - Form data handling for Mailgun API

### Benefits of API Transports
- **Better Deliverability** - Specialized email providers with reputation management
- **Enhanced Analytics** - Built-in click and open tracking
- **Higher Sending Limits** - Better rate limits compared to SMTP
- **Faster Delivery** - HTTP protocol faster than SMTP
- **Detailed Error Handling** - Rich error responses from REST APIs
- **Modern Infrastructure** - Cloud-native email delivery

### Migration Guide
Existing SMTP configurations continue to work unchanged. To add API transport support:

```typescript
// Before (SMTP only)
MailerboiModule.forRoot({
  transports: {
    host: 'smtp.gmail.com',
    port: 587,
    auth: { user: '...', pass: '...' },
  },
});

// After (API transport)
MailerboiModule.forRoot({
  transports: {
    type: 'api',
    provider: 'zeptomail',
    apiKey: process.env.ZEPTOMAIL_API_KEY,
  },
});

// Mixed (API + SMTP fallback)
MailerboiModule.forRoot({
  transports: [
    {
      type: 'api',
      name: 'primary',
      provider: 'zeptomail',
      apiKey: process.env.ZEPTOMAIL_API_KEY,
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

### Supported API Providers
| Provider | Type | Features | Rate Limits |
|----------|------|----------|------------|
| ZeptoMail | Transactional | Click/Open tracking | 10,000/hour |
| Mailtrap | Testing/Delivery | Testing tools | 1,000/month |
| SendGrid | Marketing/Transactional | Advanced analytics | 100/day (free) |
| Mailgun | Transactional | EU/US regions | 5,000/month |
| Postmark | Transactional | Fast delivery | 100/month |

## [1.0.0] - 2025-09-05

### Added
- Initial release of Mailerboi
- Full NestJS module integration with sync/async configuration
- Comprehensive email functionality using Nodemailer
- Handlebars templating engine with built-in helpers
- CLI tool for template generation and management
- Mobile-responsive email templates with dark mode support
- Email validation with typo detection
- Batch email processing with queue support
- Connection pooling and retry logic
- Preview mode for development
- RTL language support
- Multiple SMTP provider configurations
- Template caching for performance
- Comprehensive test suite
- Full TypeScript support
- Security best practices implementation

### Templates Included
- Welcome email with email verification
- Password reset template
- Order confirmation for e-commerce
- Newsletter/marketing template  
- Generic notification template
- Two-factor authentication template
- Account deletion confirmation
- Invoice/receipt template

### CLI Commands
- `mailerboi init` - Initialize templates directory
- `mailerboi generate <type>` - Generate specific template types
- `mailerboi list` - Show available template types

### Features
- Production-ready configuration
- Comprehensive error handling
- Logging integration
- Email attachment support
- Custom Handlebars helpers
- Template partial support
- Connection verification
- Rate limiting capabilities
- Webhook support for email events
- Migration guides from other packages
