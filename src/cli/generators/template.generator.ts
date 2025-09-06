export interface GeneratorOptions {
  includeStyles?: boolean;
  darkMode?: boolean;
  rtl?: boolean;
}

export class TemplateGenerator {
  async generateHtml(type: string, options: GeneratorOptions = {}): Promise<string> {
    const { includeStyles = true } = options;

    switch (type) {
      case 'welcome':
        return this.generateWelcomeHtml(includeStyles);
      case 'password-reset':
        return this.generatePasswordResetHtml(includeStyles);
      case 'order-confirmation':
        return this.generateOrderConfirmationHtml(includeStyles);
      case 'newsletter':
        return this.generateNewsletterHtml(includeStyles);
      case 'notification':
        return this.generateNotificationHtml(includeStyles);
      case 'two-factor':
        return this.generateTwoFactorHtml(includeStyles);
      case 'account-deletion':
        return this.generateAccountDeletionHtml(includeStyles);
      case 'invoice':
        return this.generateInvoiceHtml(includeStyles);
      default:
        throw new Error(`Unknown template type: ${type}`);
    }
  }

  async generateText(type: string): Promise<string> {
    switch (type) {
      case 'welcome':
        return this.generateWelcomeText();
      case 'password-reset':
        return this.generatePasswordResetText();
      case 'order-confirmation':
        return this.generateOrderConfirmationText();
      case 'newsletter':
        return this.generateNewsletterText();
      case 'notification':
        return this.generateNotificationText();
      case 'two-factor':
        return this.generateTwoFactorText();
      case 'account-deletion':
        return this.generateAccountDeletionText();
      case 'invoice':
        return this.generateInvoiceText();
      default:
        throw new Error(`Unknown template type: ${type}`);
    }
  }

  private getBaseStyles(): string {
    return `
      :root {
        --primary-color: #007bff;
        --secondary-color: #6c757d;
        --success-color: #28a745;
        --danger-color: #dc3545;
        --warning-color: #ffc107;
        --bg-color: #ffffff;
        --bg-secondary: #f8f9fa;
        --text-color: #212529;
        --text-muted: #6c757d;
        --border-color: #dee2e6;
        --shadow: 0 0.125rem 0.25rem rgba(0, 0, 0, 0.075);
      }

      @media (prefers-color-scheme: dark) {
        :root {
          --bg-color: #1a1a1a;
          --bg-secondary: #2d2d2d;
          --text-color: #ffffff;
          --text-muted: #adb5bd;
          --border-color: #495057;
          --shadow: 0 0.125rem 0.25rem rgba(255, 255, 255, 0.075);
        }
      }

      body {
        margin: 0;
        padding: 0;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
        background-color: var(--bg-color);
        color: var(--text-color);
        line-height: 1.5;
      }

      .email-container {
        max-width: 600px;
        margin: 0 auto;
        background-color: var(--bg-color);
      }

      .email-header {
        text-align: center;
        padding: 32px 20px;
        background-color: var(--bg-secondary);
        border-bottom: 1px solid var(--border-color);
      }

      .email-content {
        padding: 32px 20px;
      }

      .email-footer {
        padding: 20px;
        text-align: center;
        font-size: 12px;
        color: var(--text-muted);
        border-top: 1px solid var(--border-color);
        background-color: var(--bg-secondary);
      }

      .button {
        display: inline-block;
        padding: 12px 24px;
        background-color: var(--primary-color);
        color: #ffffff !important;
        text-decoration: none;
        border-radius: 6px;
        font-weight: 500;
        text-align: center;
        margin: 16px 0;
        border: none;
      }

      .button:hover {
        opacity: 0.9;
      }

      .button-secondary {
        background-color: var(--secondary-color);
      }

      .button-success {
        background-color: var(--success-color);
      }

      .button-danger {
        background-color: var(--danger-color);
      }

      .alert {
        padding: 16px;
        border-radius: 6px;
        margin: 16px 0;
        border-left: 4px solid;
      }

      .alert-info {
        background-color: #d1ecf1;
        border-color: #bee5eb;
        color: #0c5460;
      }

      .alert-warning {
        background-color: #fff3cd;
        border-color: #ffeaa7;
        color: #856404;
      }

      .alert-danger {
        background-color: #f8d7da;
        border-color: #f5c6cb;
        color: #721c24;
      }

      .text-center {
        text-align: center;
      }

      .text-muted {
        color: var(--text-muted);
      }

      .table {
        width: 100%;
        border-collapse: collapse;
        margin: 16px 0;
      }

      .table th,
      .table td {
        padding: 12px;
        text-align: left;
        border-bottom: 1px solid var(--border-color);
      }

      .table th {
        background-color: var(--bg-secondary);
        font-weight: 600;
      }

      @media only screen and (max-width: 600px) {
        .email-container {
          width: 100% !important;
        }
        
        .email-header,
        .email-content,
        .email-footer {
          padding-left: 16px !important;
          padding-right: 16px !important;
        }
        
        .button {
          width: 100%;
          box-sizing: border-box;
        }
      }
    `;
  }

  private generateWelcomeHtml(includeStyles: boolean): string {
    const styles = includeStyles ? `<style>${this.getBaseStyles()}</style>` : '';
    
    return `<!DOCTYPE html>
<html lang="{{lang}}" dir="{{dir}}">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="x-apple-disable-message-reformatting">
    <title>Welcome to {{appName}}</title>
    ${styles}
</head>
<body>
    <div class="email-container">
        <div class="email-header">
            <h1 style="margin: 0; color: var(--primary-color);">{{appName}}</h1>
            {{#if tagline}}
            <p style="margin: 8px 0 0 0; color: var(--text-muted);">{{tagline}}</p>
            {{/if}}
        </div>
        
        <div class="email-content">
            <h2>Welcome{{#if name}}, {{name}}{{/if}}!</h2>
            
            <p>Thank you for joining {{appName}}. We're excited to have you as part of our community!</p>
            
            {{#if verificationRequired}}
            <div class="alert alert-info">
                <strong>Email Verification Required</strong><br>
                To complete your registration and access all features, please verify your email address.
            </div>
            
            <div class="text-center">
                <a href="{{verificationUrl}}" class="button">Verify Email Address</a>
            </div>
            
            <p class="text-muted">
                This verification link will expire in {{expirationHours}} hours. 
                If you didn't create an account, you can safely ignore this email.
            </p>
            {{else}}
            <p>Your account is now active and ready to use. Here are some things you can do to get started:</p>
            
            <ul>
                <li>Complete your profile information</li>
                <li>Explore our features and tools</li>
                <li>Connect with other users</li>
                <li>Check out our help documentation</li>
            </ul>
            
            <div class="text-center">
                <a href="{{dashboardUrl}}" class="button">Go to Dashboard</a>
            </div>
            {{/if}}
            
            <p>If you have any questions or need assistance, don't hesitate to reach out to our support team.</p>
            
            <p>
                Best regards,<br>
                The {{appName}} Team
            </p>
        </div>
        
        <div class="email-footer">
            <p>{{appName}}{{#if appAddress}} | {{appAddress}}{{/if}}</p>
            <p>© {{currentYear}} {{appName}}. All rights reserved.</p>
            {{#if preferencesUrl}}
            <p><a href="{{preferencesUrl}}" style="color: var(--text-muted);">Email Preferences</a></p>
            {{/if}}
        </div>
    </div>
</body>
</html>`;
  }

  private generatePasswordResetHtml(includeStyles: boolean): string {
    const styles = includeStyles ? `<style>${this.getBaseStyles()}</style>` : '';
    
    return `<!DOCTYPE html>
<html lang="{{lang}}" dir="{{dir}}">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="x-apple-disable-message-reformatting">
    <title>Reset Your Password - {{appName}}</title>
    ${styles}
</head>
<body>
    <div class="email-container">
        <div class="email-header">
            <h1 style="margin: 0; color: var(--primary-color);">{{appName}}</h1>
        </div>
        
        <div class="email-content">
            <h2>Password Reset Request</h2>
            
            <p>Hello{{#if name}} {{name}}{{/if}},</p>
            
            <p>We received a request to reset your password for your {{appName}} account.</p>
            
            <div class="alert alert-warning">
                <strong>Reset Link Expires Soon</strong><br>
                This password reset link will expire in {{expirationMinutes}} minutes for security reasons.
            </div>
            
            <div class="text-center">
                <a href="{{resetUrl}}" class="button">Reset Password</a>
            </div>
            
            <p>If the button above doesn't work, you can copy and paste this link into your browser:</p>
            <p style="word-break: break-all; color: var(--text-muted); font-size: 14px;">{{resetUrl}}</p>
            
            <div class="alert alert-danger">
                <strong>Security Notice</strong><br>
                If you didn't request this password reset, please ignore this email. Your password will remain unchanged.
                Consider changing your password if you suspect unauthorized access to your account.
            </div>
            
            <p>
                Best regards,<br>
                The {{appName}} Security Team
            </p>
        </div>
        
        <div class="email-footer">
            <p>{{appName}}{{#if appAddress}} | {{appAddress}}{{/if}}</p>
            <p>© {{currentYear}} {{appName}}. All rights reserved.</p>
            {{#if supportUrl}}
            <p><a href="{{supportUrl}}" style="color: var(--text-muted);">Contact Support</a></p>
            {{/if}}
        </div>
    </div>
</body>
</html>`;
  }

  // Add other template generation methods...
  private generateOrderConfirmationHtml(includeStyles: boolean): string {
    const styles = includeStyles ? `<style>${this.getBaseStyles()}</style>` : '';
    
    return `<!DOCTYPE html>
<html lang="{{lang}}" dir="{{dir}}">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="x-apple-disable-message-reformatting">
    <title>Order Confirmation #{{orderNumber}} - {{appName}}</title>
    ${styles}
</head>
<body>
    <div class="email-container">
        <div class="email-header">
            <h1 style="margin: 0; color: var(--primary-color);">{{appName}}</h1>
        </div>
        
        <div class="email-content">
            <h2>Order Confirmation</h2>
            
            <p>Hello {{customerName}},</p>
            
            <p>Thank you for your order! We've received your order and it's being processed.</p>
            
            <div class="alert alert-info">
                <strong>Order #{{orderNumber}}</strong><br>
                Placed on {{formatDate orderDate 'long'}}
            </div>
            
            <h3>Order Details</h3>
            <table class="table">
                <thead>
                    <tr>
                        <th>Item</th>
                        <th>Quantity</th>
                        <th>Price</th>
                        <th>Total</th>
                    </tr>
                </thead>
                <tbody>
                    {{#each items}}
                    <tr>
                        <td>{{name}}</td>
                        <td>{{quantity}}</td>
                        <td>{{formatCurrency price currency}}</td>
                        <td>{{formatCurrency total currency}}</td>
                    </tr>
                    {{/each}}
                </tbody>
                <tfoot>
                    <tr>
                        <td colspan="3"><strong>Subtotal:</strong></td>
                        <td><strong>{{formatCurrency subtotal currency}}</strong></td>
                    </tr>
                    {{#if shipping}}
                    <tr>
                        <td colspan="3">Shipping:</td>
                        <td>{{formatCurrency shipping currency}}</td>
                    </tr>
                    {{/if}}
                    {{#if tax}}
                    <tr>
                        <td colspan="3">Tax:</td>
                        <td>{{formatCurrency tax currency}}</td>
                    </tr>
                    {{/if}}
                    <tr>
                        <td colspan="3"><strong>Total:</strong></td>
                        <td><strong>{{formatCurrency total currency}}</strong></td>
                    </tr>
                </tfoot>
            </table>
            
            {{#if shippingAddress}}
            <h3>Shipping Information</h3>
            <p>
                {{shippingAddress.name}}<br>
                {{shippingAddress.street}}<br>
                {{shippingAddress.city}}, {{shippingAddress.state}} {{shippingAddress.zip}}<br>
                {{shippingAddress.country}}
            </p>
            {{/if}}
            
            <div class="text-center">
                <a href="{{orderUrl}}" class="button">View Order Details</a>
            </div>
            
            <p>We'll send you another email when your order ships with tracking information.</p>
            
            <p>
                Thank you for your business!<br>
                The {{appName}} Team
            </p>
        </div>
        
        <div class="email-footer">
            <p>{{appName}}{{#if appAddress}} | {{appAddress}}{{/if}}</p>
            <p>© {{currentYear}} {{appName}}. All rights reserved.</p>
        </div>
    </div>
</body>
</html>`;
  }

  // Text versions
  private generateWelcomeText(): string {
    return `Welcome to {{appName}}!

Hello{{#if name}} {{name}}{{/if}},

Thank you for joining {{appName}}. We're excited to have you as part of our community!

{{#if verificationRequired}}
EMAIL VERIFICATION REQUIRED

To complete your registration and access all features, please verify your email address by visiting:
{{verificationUrl}}

This verification link will expire in {{expirationHours}} hours.

If you didn't create an account, you can safely ignore this email.
{{else}}
Your account is now active and ready to use. Here are some things you can do to get started:

- Complete your profile information
- Explore our features and tools  
- Connect with other users
- Check out our help documentation

Visit your dashboard: {{dashboardUrl}}
{{/if}}

If you have any questions or need assistance, don't hesitate to reach out to our support team.

Best regards,
The {{appName}} Team

---
{{appName}}{{#if appAddress}} | {{appAddress}}{{/if}}
© {{currentYear}} {{appName}}. All rights reserved.
{{#if preferencesUrl}}
Email Preferences: {{preferencesUrl}}
{{/if}}`;
  }

  private generatePasswordResetText(): string {
    return `Password Reset Request - {{appName}}

Hello{{#if name}} {{name}}{{/if}},

We received a request to reset your password for your {{appName}} account.

RESET LINK EXPIRES SOON
This password reset link will expire in {{expirationMinutes}} minutes for security reasons.

Reset your password: {{resetUrl}}

SECURITY NOTICE
If you didn't request this password reset, please ignore this email. Your password will remain unchanged. Consider changing your password if you suspect unauthorized access to your account.

Best regards,
The {{appName}} Security Team

---
{{appName}}{{#if appAddress}} | {{appAddress}}{{/if}}
© {{currentYear}} {{appName}}. All rights reserved.
{{#if supportUrl}}
Contact Support: {{supportUrl}}
{{/if}}`;
  }

  private generateOrderConfirmationText(): string {
    return `Order Confirmation #{{orderNumber}} - {{appName}}

Hello {{customerName}},

Thank you for your order! We've received your order and it's being processed.

ORDER #{{orderNumber}}
Placed on {{formatDate orderDate 'long'}}

ORDER DETAILS
{{#each items}}
{{name}} - Qty: {{quantity}} - {{formatCurrency price currency}} = {{formatCurrency total currency}}
{{/each}}

Subtotal: {{formatCurrency subtotal currency}}
{{#if shipping}}Shipping: {{formatCurrency shipping currency}}{{/if}}
{{#if tax}}Tax: {{formatCurrency tax currency}}{{/if}}
Total: {{formatCurrency total currency}}

{{#if shippingAddress}}
SHIPPING INFORMATION
{{shippingAddress.name}}
{{shippingAddress.street}}
{{shippingAddress.city}}, {{shippingAddress.state}} {{shippingAddress.zip}}
{{shippingAddress.country}}
{{/if}}

View order details: {{orderUrl}}

We'll send you another email when your order ships with tracking information.

Thank you for your business!
The {{appName}} Team

---
{{appName}}{{#if appAddress}} | {{appAddress}}{{/if}}
© {{currentYear}} {{appName}}. All rights reserved.`;
  }

  // Placeholder methods for other templates
  private generateNewsletterHtml(includeStyles: boolean): string {
    // Implementation for newsletter template
    return `<!DOCTYPE html>
<html>
<head><title>Newsletter</title></head>
<body>
    <h1>{{title}}</h1>
    <div>{{{content}}}</div>
    <a href="{{unsubscribeUrl}}">Unsubscribe</a>
</body>
</html>`;
  }

  private generateNotificationHtml(includeStyles: boolean): string {
    return `<!DOCTYPE html>
<html>
<head><title>{{title}}</title></head>
<body>
    <h1>{{title}}</h1>
    <p>{{message}}</p>
    {{#if actionUrl}}<a href="{{actionUrl}}">{{actionText}}</a>{{/if}}
</body>
</html>`;
  }

  private generateTwoFactorHtml(includeStyles: boolean): string {
    return `<!DOCTYPE html>
<html>
<head><title>Two-Factor Authentication</title></head>
<body>
    <h1>Your verification code</h1>
    <h2>{{code}}</h2>
    <p>This code expires in {{expirationMinutes}} minutes.</p>
</body>
</html>`;
  }

  private generateAccountDeletionHtml(includeStyles: boolean): string {
    return `<!DOCTYPE html>
<html>
<head><title>Account Deletion</title></head>
<body>
    <h1>Confirm Account Deletion</h1>
    <p>Hello {{name}}, please confirm you want to delete your account.</p>
    <a href="{{confirmationUrl}}">Confirm Deletion</a>
</body>
</html>`;
  }

  private generateInvoiceHtml(includeStyles: boolean): string {
    return `<!DOCTYPE html>
<html>
<head><title>Invoice #{{invoiceNumber}}</title></head>
<body>
    <h1>Invoice #{{invoiceNumber}}</h1>
    <p>Due: {{formatDate dueDate}}</p>
    <p>Total: {{formatCurrency total}}</p>
</body>
</html>`;
  }

  // Text versions for remaining templates
  private generateNewsletterText(): string {
    return `{{title}}\n\n{{{content}}}\n\nUnsubscribe: {{unsubscribeUrl}}`;
  }

  private generateNotificationText(): string {
    return `{{title}}\n\n{{message}}\n\n{{#if actionUrl}}{{actionText}}: {{actionUrl}}{{/if}}`;
  }

  private generateTwoFactorText(): string {
    return `Your verification code: {{code}}\n\nThis code expires in {{expirationMinutes}} minutes.`;
  }

  private generateAccountDeletionText(): string {
    return `Account Deletion Confirmation\n\nHello {{name}}, please confirm you want to delete your account.\n\nConfirm: {{confirmationUrl}}`;
  }

  private generateInvoiceText(): string {
    return `Invoice #{{invoiceNumber}}\n\nDue: {{formatDate dueDate}}\nTotal: {{formatCurrency total}}`;
  }
}
