# Deployment Guide for Mailerboi

This guide covers how to deploy and publish the Mailerboi package to npm and use it in production environments.

## Pre-deployment Checklist

### 1. Code Quality
- [ ] All TypeScript compilation passes without errors
- [ ] All tests pass (`npm test`)
- [ ] Code coverage meets minimum threshold
- [ ] ESLint and Prettier checks pass
- [ ] All dependencies are up to date

### 2. Documentation
- [ ] README.md is complete and accurate
- [ ] API documentation is up to date
- [ ] Examples are working and tested
- [ ] CHANGELOG.md includes all changes
- [ ] Migration guides are complete

### 3. Security
- [ ] No sensitive information in code
- [ ] Dependencies have been security audited
- [ ] Input validation is comprehensive
- [ ] Email sanitization is in place

## Publishing to NPM

### 1. Prepare for Publishing

```bash
# 1. Ensure you're logged in to npm
npm login

# 2. Update version (choose one)
npm version patch  # for bug fixes (1.0.0 -> 1.0.1)
npm version minor  # for new features (1.0.0 -> 1.1.0)
npm version major  # for breaking changes (1.0.0 -> 2.0.0)

# 3. Run final checks
npm run build
npm test
npm run lint

# 4. Publish to npm
npm publish --access public
```

### 2. Publishing Workflow

The package includes automatic build scripts in `package.json`:

```json
{
  "scripts": {
    "prepublishOnly": "npm run build",
    "prepare": "npm run build"
  }
}
```

This ensures the package is built before publishing.

### 3. Beta/RC Releases

For testing releases:

```bash
# Beta release
npm version prerelease --preid=beta
npm publish --tag beta

# Release candidate
npm version prerelease --preid=rc
npm publish --tag rc

# Install beta version
npm install mailerboi@beta
```

## Production Deployment

### 1. Environment Configuration

#### Required Environment Variables

```env
# SMTP Configuration (Primary)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password

# Application Settings
APP_NAME=Your Application
APP_URL=https://yourapp.com
FROM_EMAIL=Your App <noreply@yourapp.com>

# Template Settings
TEMPLATE_DIR=./templates
TEMPLATE_CACHE=true

# Production Settings
NODE_ENV=production
EMAIL_PREVIEW=false
VERIFY_CONNECTION=true
```

#### Optional Environment Variables

```env
# Backup SMTP (Recommended for production)
BACKUP_SMTP_HOST=smtp.sendgrid.net
BACKUP_SMTP_PORT=587
BACKUP_SMTP_USER=apikey
BACKUP_SMTP_PASS=your-sendgrid-api-key

# Rate Limiting
RATE_LIMIT_MAX=1000
RATE_LIMIT_WINDOW_MS=3600000

# Retry Configuration
RETRY_ATTEMPTS=3
RETRY_DELAY=1000

# Connection Pool Settings
SMTP_POOL=true
SMTP_MAX_CONNECTIONS=10
SMTP_MAX_MESSAGES=100
```

### 2. NestJS Application Setup

#### app.module.ts

```typescript
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MailerboiModule } from 'mailerboi';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.production', '.env'],
    }),
    MailerboiModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        transports: [
          {
            name: 'primary',
            host: configService.get('SMTP_HOST'),
            port: configService.get('SMTP_PORT'),
            secure: configService.get('SMTP_SECURE') === 'true',
            auth: {
              user: configService.get('SMTP_USER'),
              pass: configService.get('SMTP_PASS'),
            },
            pool: configService.get('SMTP_POOL') === 'true',
            maxConnections: parseInt(configService.get('SMTP_MAX_CONNECTIONS', '5')),
            maxMessages: parseInt(configService.get('SMTP_MAX_MESSAGES', '100')),
          },
          ...(configService.get('BACKUP_SMTP_HOST') ? [{
            name: 'backup',
            host: configService.get('BACKUP_SMTP_HOST'),
            port: configService.get('BACKUP_SMTP_PORT'),
            auth: {
              user: configService.get('BACKUP_SMTP_USER'),
              pass: configService.get('BACKUP_SMTP_PASS'),
            },
          }] : []),
        ],
        defaults: {
          from: configService.get('FROM_EMAIL'),
        },
        template: {
          dir: configService.get('TEMPLATE_DIR', './templates'),
          cache: configService.get('NODE_ENV') === 'production',
        },
        preview: configService.get('EMAIL_PREVIEW') === 'true',
        verifyConnection: configService.get('VERIFY_CONNECTION') === 'true',
        retry: {
          attempts: parseInt(configService.get('RETRY_ATTEMPTS', '3')),
          delay: parseInt(configService.get('RETRY_DELAY', '1000')),
        },
        rateLimit: {
          max: parseInt(configService.get('RATE_LIMIT_MAX', '1000')),
          windowMs: parseInt(configService.get('RATE_LIMIT_WINDOW_MS', '3600000')),
        },
        globalContext: {
          appName: configService.get('APP_NAME'),
          appUrl: configService.get('APP_URL'),
          currentYear: new Date().getFullYear(),
        },
      }),
      inject: [ConfigService],
    }),
  ],
})
export class AppModule {}
```

### 3. Docker Deployment

#### Dockerfile

```dockerfile
FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy application code
COPY . .

# Build application
RUN npm run build

# Create templates directory
RUN mkdir -p templates

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3000/health || exit 1

# Start application
CMD ["npm", "start"]
```

#### docker-compose.yml

```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - SMTP_HOST=${SMTP_HOST}
      - SMTP_PORT=${SMTP_PORT}
      - SMTP_USER=${SMTP_USER}
      - SMTP_PASS=${SMTP_PASS}
      - FROM_EMAIL=${FROM_EMAIL}
      - APP_NAME=${APP_NAME}
      - APP_URL=${APP_URL}
    volumes:
      - ./templates:/app/templates:ro
      - ./logs:/app/logs
    restart: unless-stopped
    
  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    restart: unless-stopped
    
volumes:
  templates:
  logs:
```

### 4. Kubernetes Deployment

#### deployment.yaml

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: mailerboi-app
spec:
  replicas: 3
  selector:
    matchLabels:
      app: mailerboi-app
  template:
    metadata:
      labels:
        app: mailerboi-app
    spec:
      containers:
      - name: app
        image: your-registry/mailerboi-app:latest
        ports:
        - containerPort: 3000
        env:
        - name: NODE_ENV
          value: "production"
        - name: SMTP_HOST
          valueFrom:
            secretKeyRef:
              name: smtp-secrets
              key: host
        - name: SMTP_USER
          valueFrom:
            secretKeyRef:
              name: smtp-secrets
              key: user
        - name: SMTP_PASS
          valueFrom:
            secretKeyRef:
              name: smtp-secrets
              key: password
        - name: FROM_EMAIL
          valueFrom:
            configMapKeyRef:
              name: app-config
              key: from-email
        volumeMounts:
        - name: templates
          mountPath: /app/templates
          readOnly: true
        livenessProbe:
          httpGet:
            path: /health
            port: 3000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /health
            port: 3000
          initialDelaySeconds: 5
          periodSeconds: 5
      volumes:
      - name: templates
        configMap:
          name: email-templates
---
apiVersion: v1
kind: Service
metadata:
  name: mailerboi-service
spec:
  selector:
    app: mailerboi-app
  ports:
  - port: 80
    targetPort: 3000
  type: LoadBalancer
```

#### secrets.yaml

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: smtp-secrets
type: Opaque
stringData:
  host: smtp.gmail.com
  user: your-email@gmail.com
  password: your-app-password
---
apiVersion: v1
kind: ConfigMap
metadata:
  name: app-config
data:
  from-email: "Your App <noreply@yourapp.com>"
  app-name: "Your Application"
  app-url: "https://yourapp.com"
```

## Monitoring and Logging

### 1. Application Logging

```typescript
// email.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { MailerboiService } from 'mailerboi';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(private readonly mailerService: MailerboiService) {}

  async sendEmailWithLogging(options: EmailOptions) {
    const startTime = Date.now();
    
    try {
      this.logger.log(`Sending email to ${options.to} with template ${options.template}`);
      
      const result = await this.mailerService.sendEmail(options);
      
      const duration = Date.now() - startTime;
      
      if (result.success) {
        this.logger.log(`Email sent successfully in ${duration}ms: ${result.messageId}`);
      } else {
        this.logger.error(`Email send failed after ${duration}ms: ${result.error}`);
      }
      
      return result;
    } catch (error) {
      const duration = Date.now() - startTime;
      this.logger.error(`Email send error after ${duration}ms: ${error.message}`, error.stack);
      throw error;
    }
  }
}
```

### 2. Health Checks

```typescript
// health.controller.ts
import { Controller, Get } from '@nestjs/common';
import { MailerboiService } from 'mailerboi';

@Controller('health')
export class HealthController {
  constructor(private readonly mailerService: MailerboiService) {}

  @Get()
  async check() {
    const isEmailHealthy = await this.mailerService.testConnection();
    
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      services: {
        email: isEmailHealthy ? 'healthy' : 'unhealthy',
      },
    };
  }
}
```

### 3. Metrics Collection

```typescript
// metrics.service.ts
import { Injectable } from '@nestjs/common';

@Injectable()
export class MetricsService {
  private emailsSent = 0;
  private emailsFailed = 0;
  private averageResponseTime = 0;

  recordEmailSent(duration: number) {
    this.emailsSent++;
    this.updateAverageResponseTime(duration);
  }

  recordEmailFailed() {
    this.emailsFailed++;
  }

  getMetrics() {
    return {
      emailsSent: this.emailsSent,
      emailsFailed: this.emailsFailed,
      successRate: this.emailsSent / (this.emailsSent + this.emailsFailed),
      averageResponseTime: this.averageResponseTime,
    };
  }

  private updateAverageResponseTime(duration: number) {
    this.averageResponseTime = 
      (this.averageResponseTime * (this.emailsSent - 1) + duration) / this.emailsSent;
  }
}
```

## Security Considerations

### 1. SMTP Credentials

- Use app passwords instead of regular passwords
- Store credentials in secure secret management systems
- Rotate credentials regularly
- Use different credentials for different environments

### 2. Email Security

- Validate all email addresses
- Sanitize template variables
- Implement rate limiting
- Use DKIM/SPF records
- Monitor for abuse

### 3. Template Security

- Store templates in read-only locations in production
- Validate template content before compilation
- Escape user-provided content
- Use Content Security Policy headers

## Performance Optimization

### 1. Connection Pooling

```typescript
MailerboiModule.forRoot({
  transports: {
    // ... other config
    pool: true,
    maxConnections: 10,
    maxMessages: 100,
  },
});
```

### 2. Template Caching

```typescript
MailerboiModule.forRoot({
  template: {
    cache: process.env.NODE_ENV === 'production',
    // ... other config
  },
});
```

### 3. Batch Processing

```typescript
// Process emails in batches to avoid overwhelming SMTP servers
await mailerService.sendBatchEmails({
  template: 'newsletter',
  recipients: subscribers,
  batchSize: 50,
  batchDelay: 2000, // 2 second delay between batches
});
```

## Backup and Recovery

### 1. Multiple SMTP Providers

Configure backup SMTP providers for failover:

```typescript
MailerboiModule.forRoot({
  transports: [
    { name: 'primary', host: 'smtp.primary.com', /* ... */ },
    { name: 'backup', host: 'smtp.backup.com', /* ... */ },
  ],
});
```

### 2. Queue System

For critical emails, consider using a queue system:

```typescript
// With Bull Queue
@Processor('email')
export class EmailProcessor {
  @Process('send')
  async sendEmail(job: Job<EmailOptions>) {
    try {
      return await this.mailerService.sendEmail(job.data);
    } catch (error) {
      // Retry logic handled by Bull
      throw error;
    }
  }
}
```

## Troubleshooting

### Common Issues

1. **SMTP Authentication Errors**
   - Check credentials
   - Verify app password is used
   - Check firewall settings

2. **Connection Timeouts**
   - Increase connection timeout
   - Check network connectivity
   - Verify SMTP server settings

3. **Template Not Found**
   - Verify template directory path
   - Check file permissions
   - Ensure templates are copied in Docker builds

4. **High Memory Usage**
   - Enable template caching
   - Limit connection pool size
   - Monitor batch sizes

### Debug Mode

Enable debug logging:

```typescript
MailerboiModule.forRoot({
  // ... other config
  preview: true, // Logs emails instead of sending
});
```

This comprehensive deployment guide should help you successfully deploy Mailerboi in production environments.
