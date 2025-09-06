# Mailerboi Usage Examples

This directory contains comprehensive examples of how to use Mailerboi in real-world scenarios.

## Basic Setup Examples

### 1. Simple Configuration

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
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS,
        },
      },
      defaults: {
        from: 'Your App <noreply@yourapp.com>',
      },
      template: {
        dir: './templates',
        cache: true,
      },
    }),
  ],
})
export class AppModule {}
```

### 2. Multiple Transport Configuration

```typescript
// app.module.ts
MailerboiModule.forRoot({
  transports: [
    {
      name: 'transactional',
      host: 'smtp.sendgrid.net',
      port: 587,
      auth: {
        user: 'apikey',
        pass: process.env.SENDGRID_API_KEY,
      },
    },
    {
      name: 'marketing',
      host: 'smtp.mailgun.org',
      port: 587,
      auth: {
        user: process.env.MAILGUN_USER,
        pass: process.env.MAILGUN_PASS,
      },
    },
  ],
  defaults: {
    from: 'Your App <noreply@yourapp.com>',
  },
  template: {
    dir: './templates',
    cache: process.env.NODE_ENV === 'production',
  },
})
```

## Service Usage Examples

### 1. User Registration Service

```typescript
// user.service.ts
import { Injectable } from '@nestjs/common';
import { MailerboiService } from 'mailerboi';

@Injectable()
export class UserService {
  constructor(private readonly mailerService: MailerboiService) {}

  async registerUser(userData: CreateUserDto) {
    // Create user in database
    const user = await this.userRepository.save(userData);
    
    // Generate verification token
    const verificationToken = this.generateToken();
    
    // Send welcome email
    await this.mailerService.sendEmail({
      to: user.email,
      subject: 'Welcome to Our Platform!',
      template: 'welcome',
      context: {
        name: user.firstName,
        verificationUrl: `${process.env.APP_URL}/verify/${verificationToken}`,
        appName: 'Your Platform',
        verificationRequired: true,
        expirationHours: 24,
      },
    });

    return user;
  }

  async sendPasswordReset(email: string) {
    const user = await this.userRepository.findByEmail(email);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const resetToken = this.generateResetToken(user.id);
    
    await this.mailerService.sendEmail({
      to: user.email,
      subject: 'Password Reset Request',
      template: 'password-reset',
      context: {
        name: user.firstName,
        resetUrl: `${process.env.APP_URL}/reset-password/${resetToken}`,
        expirationMinutes: 30,
        appName: 'Your Platform',
      },
    });
  }

  private generateToken(): string {
    return Math.random().toString(36).substring(2, 15) + 
           Math.random().toString(36).substring(2, 15);
  }

  private generateResetToken(userId: string): string {
    // Implementation for secure reset token generation
    return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '30m' });
  }
}
```

### 2. E-commerce Order Service

```typescript
// order.service.ts
import { Injectable } from '@nestjs/common';
import { MailerboiService } from 'mailerboi';

@Injectable()
export class OrderService {
  constructor(private readonly mailerService: MailerboiService) {}

  async confirmOrder(orderId: string) {
    const order = await this.orderRepository.findById(orderId);
    
    await this.mailerService.sendEmail({
      to: order.customer.email,
      subject: `Order Confirmation #${order.number}`,
      template: 'order-confirmation',
      context: {
        customerName: order.customer.firstName,
        orderNumber: order.number,
        orderDate: order.createdAt,
        items: order.items.map(item => ({
          name: item.product.name,
          quantity: item.quantity,
          price: item.price,
          total: item.quantity * item.price,
        })),
        subtotal: order.subtotal,
        shipping: order.shippingCost,
        tax: order.tax,
        total: order.total,
        currency: order.currency,
        shippingAddress: order.shippingAddress,
        orderUrl: `${process.env.APP_URL}/orders/${order.id}`,
      },
    });
  }

  async sendShippingNotification(orderId: string, trackingNumber: string) {
    const order = await this.orderRepository.findById(orderId);
    
    await this.mailerService.sendEmail({
      to: order.customer.email,
      subject: `Your Order #${order.number} Has Shipped!`,
      template: 'shipping-notification',
      context: {
        customerName: order.customer.firstName,
        orderNumber: order.number,
        trackingNumber,
        trackingUrl: `https://tracking.example.com/${trackingNumber}`,
        estimatedDelivery: order.estimatedDelivery,
      },
    });
  }
}
```

### 3. Newsletter Service

```typescript
// newsletter.service.ts
import { Injectable } from '@nestjs/common';
import { MailerboiService } from 'mailerboi';
import { Cron, CronExpression } from '@nestjs/schedule';

@Injectable()
export class NewsletterService {
  constructor(private readonly mailerService: MailerboiService) {}

  async sendNewsletterToSegment(segmentId: string, content: NewsletterContent) {
    const subscribers = await this.getActiveSubscribers(segmentId);
    
    const results = await this.mailerService.sendBatchEmails({
      template: 'newsletter',
      recipients: subscribers.map(subscriber => ({
        to: {
          email: subscriber.email,
          name: subscriber.firstName,
        },
        context: {
          firstName: subscriber.firstName,
          content: content.html,
          unsubscribeUrl: `${process.env.APP_URL}/unsubscribe/${subscriber.unsubscribeToken}`,
          preferencesUrl: `${process.env.APP_URL}/preferences/${subscriber.id}`,
        },
      })),
      common: {
        subject: content.subject,
        transport: 'marketing', // Use marketing transport
      },
      batchSize: 100, // Send in batches of 100
      batchDelay: 5000, // 5 second delay between batches
    });

    // Log results
    const successCount = results.filter(r => r.success).length;
    console.log(`Newsletter sent: ${successCount}/${results.length} successful`);
    
    return results;
  }

  @Cron(CronExpression.EVERY_WEEK)
  async sendWeeklyDigest() {
    const content = await this.generateWeeklyContent();
    await this.sendNewsletterToSegment('weekly-digest', content);
  }

  private async getActiveSubscribers(segmentId: string) {
    return this.subscriberRepository.find({
      where: {
        segmentId,
        isActive: true,
        isUnsubscribed: false,
      },
    });
  }
}
```

### 4. Notification Service

```typescript
// notification.service.ts
import { Injectable } from '@nestjs/common';
import { MailerboiService } from 'mailerboi';

@Injectable()
export class NotificationService {
  constructor(private readonly mailerService: MailerboiService) {}

  async sendSystemAlert(type: 'info' | 'warning' | 'error', message: string, recipients: string[]) {
    const emailPromises = recipients.map(email => 
      this.mailerService.sendEmail({
        to: email,
        subject: `System Alert: ${type.toUpperCase()}`,
        template: 'notification',
        context: {
          title: `System ${type.charAt(0).toUpperCase() + type.slice(1)}`,
          message,
          alertType: type,
          timestamp: new Date().toISOString(),
        },
        priority: type === 'error' ? 'high' : 'normal',
      })
    );

    return Promise.allSettled(emailPromises);
  }

  async sendTwoFactorCode(userId: string, code: string) {
    const user = await this.userRepository.findById(userId);
    
    await this.mailerService.sendEmail({
      to: user.email,
      subject: 'Your Two-Factor Authentication Code',
      template: 'two-factor',
      context: {
        code,
        expirationMinutes: 5,
        appName: 'Your App',
      },
      priority: 'high',
    });
  }

  async sendAccountDeletionConfirmation(userId: string) {
    const user = await this.userRepository.findById(userId);
    const confirmationToken = this.generateDeletionToken(userId);
    
    await this.mailerService.sendEmail({
      to: user.email,
      subject: 'Confirm Account Deletion',
      template: 'account-deletion',
      context: {
        name: user.firstName,
        confirmationUrl: `${process.env.APP_URL}/confirm-deletion/${confirmationToken}`,
        appName: 'Your App',
      },
    });
  }
}
```

## Advanced Configuration Examples

### 1. Development vs Production Configuration

```typescript
// config/email.config.ts
import { MailerboiModuleOptions } from 'mailerboi';

export const createEmailConfig = (): MailerboiModuleOptions => {
  const isProduction = process.env.NODE_ENV === 'production';
  
  return {
    transports: {
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
      pool: isProduction,
      maxConnections: isProduction ? 10 : 1,
    },
    defaults: {
      from: process.env.FROM_EMAIL,
    },
    template: {
      dir: './templates',
      cache: isProduction,
    },
    preview: !isProduction,
    verifyConnection: isProduction,
    retry: {
      attempts: isProduction ? 3 : 1,
      delay: 1000,
    },
    globalContext: {
      appName: process.env.APP_NAME,
      appUrl: process.env.APP_URL,
      currentYear: new Date().getFullYear(),
    },
  };
};

// app.module.ts
@Module({
  imports: [
    ConfigModule.forRoot(),
    MailerboiModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: createEmailConfig,
      inject: [ConfigService],
    }),
  ],
})
export class AppModule {}
```

### 2. Custom Handlebars Helpers

```typescript
// config/email.config.ts
export const createEmailConfig = (): MailerboiModuleOptions => ({
  // ... other config
  template: {
    dir: './templates',
    cache: true,
    options: {
      helpers: {
        // Format phone numbers
        formatPhone: (phone: string) => {
          const cleaned = phone.replace(/\D/g, '');
          const match = cleaned.match(/^(\d{3})(\d{3})(\d{4})$/);
          return match ? `(${match[1]}) ${match[2]}-${match[3]}` : phone;
        },
        
        // Highlight text
        highlight: (text: string) => `<mark style="background: yellow;">${text}</mark>`,
        
        // Format file size
        formatBytes: (bytes: number) => {
          if (bytes === 0) return '0 Bytes';
          const k = 1024;
          const sizes = ['Bytes', 'KB', 'MB', 'GB'];
          const i = Math.floor(Math.log(bytes) / Math.log(k));
          return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
        },
        
        // Conditional class helper
        cssClass: (condition: boolean, trueClass: string, falseClass = '') => {
          return condition ? trueClass : falseClass;
        },
      },
    },
  },
});
```

### 3. Error Handling and Logging

```typescript
// email.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { MailerboiService } from 'mailerboi';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(private readonly mailerService: MailerboiService) {}

  async sendEmailWithFallback(options: EmailOptions, fallbackTransport?: string) {
    try {
      const result = await this.mailerService.sendEmail(options);
      
      if (result.success) {
        this.logger.log(`Email sent successfully to ${options.to}: ${result.messageId}`);
        return result;
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      this.logger.error(`Primary email send failed: ${error.message}`);
      
      if (fallbackTransport) {
        this.logger.log(`Attempting fallback transport: ${fallbackTransport}`);
        
        try {
          return await this.mailerService.sendEmail({
            ...options,
            transport: fallbackTransport,
          });
        } catch (fallbackError) {
          this.logger.error(`Fallback email send failed: ${fallbackError.message}`);
          throw fallbackError;
        }
      }
      
      throw error;
    }
  }

  async validateAndSendEmail(options: EmailOptions) {
    // Validate email address
    const validation = this.mailerService.validateEmail(options.to as string);
    
    if (!validation.valid) {
      throw new BadRequestException(`Invalid email address: ${validation.errors.join(', ')}`);
    }
    
    if (validation.warnings.length > 0) {
      this.logger.warn(`Email validation warnings for ${options.to}: ${validation.warnings.join(', ')}`);
    }
    
    return this.sendEmailWithFallback(options, 'backup');
  }
}
```

## Testing Examples

### 1. Unit Testing with Mocks

```typescript
// email.service.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { MailerboiService } from 'mailerboi';
import { EmailService } from './email.service';

describe('EmailService', () => {
  let service: EmailService;
  let mailerService: jest.Mocked<MailerboiService>;

  beforeEach(async () => {
    const mockMailerService = {
      sendEmail: jest.fn(),
      validateEmail: jest.fn(),
      sendBatchEmails: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EmailService,
        {
          provide: MailerboiService,
          useValue: mockMailerService,
        },
      ],
    }).compile();

    service = module.get<EmailService>(EmailService);
    mailerService = module.get(MailerboiService);
  });

  it('should send welcome email successfully', async () => {
    const mockResult = {
      success: true,
      messageId: 'test-message-id',
      timestamp: new Date(),
    };
    
    mailerService.sendEmail.mockResolvedValue(mockResult);
    mailerService.validateEmail.mockReturnValue({
      valid: true,
      email: 'test@example.com',
      errors: [],
      warnings: [],
    });

    const result = await service.validateAndSendEmail({
      to: 'test@example.com',
      subject: 'Welcome!',
      template: 'welcome',
      context: { name: 'Test User' },
    });

    expect(result.success).toBe(true);
    expect(mailerService.sendEmail).toHaveBeenCalledWith({
      to: 'test@example.com',
      subject: 'Welcome!',
      template: 'welcome',
      context: { name: 'Test User' },
    });
  });

  it('should handle validation errors', async () => {
    mailerService.validateEmail.mockReturnValue({
      valid: false,
      email: 'invalid-email',
      errors: ['Invalid email format'],
      warnings: [],
    });

    await expect(service.validateAndSendEmail({
      to: 'invalid-email',
      subject: 'Test',
      template: 'welcome',
    })).rejects.toThrow('Invalid email address: Invalid email format');
  });
});
```

### 2. Integration Testing

```typescript
// email.integration.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { MailerboiModule, MailerboiService } from 'mailerboi';

describe('Email Integration', () => {
  let app: TestingModule;
  let mailerService: MailerboiService;

  beforeAll(async () => {
    app = await Test.createTestingModule({
      imports: [
        MailerboiModule.forRoot({
          transports: {
            host: 'localhost',
            port: 1025, // Mailhog or similar test SMTP server
            secure: false,
          },
          template: {
            dir: './test/templates',
            cache: false,
          },
          preview: false, // Test actual sending
        }),
      ],
    }).compile();

    mailerService = app.get<MailerboiService>(MailerboiService);
  });

  afterAll(async () => {
    await app.close();
  });

  it('should send email using template', async () => {
    const result = await mailerService.sendEmail({
      to: 'test@example.com',
      subject: 'Integration Test',
      template: 'welcome',
      context: {
        name: 'Test User',
        appName: 'Test App',
      },
    });

    expect(result.success).toBe(true);
    expect(result.messageId).toBeDefined();
  });

  it('should send batch emails', async () => {
    const results = await mailerService.sendBatchEmails({
      template: 'newsletter',
      recipients: [
        { to: 'user1@example.com', context: { name: 'User 1' } },
        { to: 'user2@example.com', context: { name: 'User 2' } },
      ],
      batchSize: 2,
    });

    expect(results).toHaveLength(2);
    expect(results.every(r => r.success)).toBe(true);
  });
});
```

## Environment Configuration

### .env Example

```env
# SMTP Configuration
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password

# Backup SMTP (optional)
BACKUP_SMTP_HOST=smtp.sendgrid.net
BACKUP_SMTP_USER=apikey
BACKUP_SMTP_PASS=your-sendgrid-api-key

# Application
APP_NAME=Your Application
APP_URL=https://yourapp.com
FROM_EMAIL=Your App <noreply@yourapp.com>

# Template Configuration
TEMPLATE_DIR=./templates
TEMPLATE_CACHE=true

# Development
NODE_ENV=production
EMAIL_PREVIEW=false
```

This comprehensive example collection demonstrates real-world usage patterns and best practices for Mailerboi in production applications.
