import * as fs from 'fs-extra';
import * as path from 'path';
import chalk from 'chalk';
import { TEMPLATE_TYPES } from '../../constants';

export interface InitOptions {
  dir: string;
  force: boolean;
}

export class InitCommand {
  async execute(options: InitOptions): Promise<void> {
    const templateDir = path.resolve(process.cwd(), options.dir);
    
    console.log(chalk.blue(`Initializing templates directory: ${templateDir}`));

    // Create templates directory
    await fs.ensureDir(templateDir);

    // Create README.md
    await this.createReadme(templateDir, options.force);
    
    // Create examples directory
    const examplesDir = path.join(templateDir, 'examples');
    await fs.ensureDir(examplesDir);
    
    // Create example templates
    await this.createExampleTemplates(examplesDir, options.force);
    
    // Create partials directory
    const partialsDir = path.join(templateDir, 'partials');
    await fs.ensureDir(partialsDir);
    
    // Create common partials
    await this.createPartials(partialsDir, options.force);

    console.log(chalk.green('✅ Templates directory initialized successfully!'));
    console.log(chalk.yellow('\nNext steps:'));
    console.log(`  1. Configure your Mailerboi module to use: ${options.dir}`);
    console.log('  2. Generate templates: mailerboi generate <type>');
    console.log('  3. Customize templates in the examples directory');
  }

  private async createReadme(templateDir: string, force: boolean): Promise<void> {
    const readmePath = path.join(templateDir, 'README.md');
    
    if (await fs.pathExists(readmePath) && !force) {
      console.log(chalk.yellow('⚠️  README.md already exists, skipping...'));
      return;
    }

    const readmeContent = `# Email Templates

This directory contains email templates for your application.

## Structure

\`\`\`
templates/
├── README.md           # This file
├── examples/          # Example templates
├── partials/          # Reusable template parts
└── your-templates/    # Your custom templates
\`\`\`

## Available Template Types

${TEMPLATE_TYPES.map(type => `- \`${type}\``).join('\n')}

## Usage

### Generate a new template:
\`\`\`bash
mailerboi generate welcome
mailerboi generate password-reset --name custom-reset
\`\`\`

### Configure in your NestJS module:

#### SMTP Configuration:
\`\`\`typescript
MailerboiModule.forRoot({
  transports: {
    host: 'smtp.gmail.com',
    port: 587,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  },
  template: {
    dir: path.join(__dirname, '../templates'),
    cache: true,
  },
})
\`\`\`

#### API Configuration (Recommended):
\`\`\`typescript
MailerboiModule.forRoot({
  transports: {
    type: 'api',
    provider: 'zeptomail', // or 'mailtrap', 'sendgrid', 'mailgun', 'postmark'
    apiKey: process.env.ZEPTOMAIL_API_KEY,
  },
  template: {
    dir: path.join(__dirname, '../templates'),
    cache: true,
  },
})
\`\`\`

### Send an email:
\`\`\`typescript
await mailerboiService.sendEmail({
  to: 'user@example.com',
  subject: 'Welcome!',
  template: 'welcome',
  context: {
    name: 'John Doe',
    verificationUrl: 'https://example.com/verify/123'
  }
});
\`\`\`

## Template Variables

Templates use Handlebars syntax. Common variables:

- \`{{name}}\` - User's name
- \`{{email}}\` - User's email
- \`{{appName}}\` - Application name
- \`{{appUrl}}\` - Application URL
- \`{{date}}\` - Current date

## Handlebars Helpers

Built-in helpers available:

- \`{{formatDate date 'short'}}\` - Format dates
- \`{{formatCurrency amount 'USD'}}\` - Format currency
- \`{{uppercase text}}\` - Convert to uppercase
- \`{{lowercase text}}\` - Convert to lowercase
- \`{{capitalize text}}\` - Capitalize first letter

## Dark Mode Support

Templates include CSS variables for dark mode support:

\`\`\`css
:root {
  --bg-color: #ffffff;
  --text-color: #000000;
}

@media (prefers-color-scheme: dark) {
  :root {
    --bg-color: #1a1a1a;
    --text-color: #ffffff;
  }
}
\`\`\`

## RTL Support

For RTL languages, add \`dir="rtl"\` to the html element and include RTL styles.

## Best Practices

1. Keep templates mobile-responsive
2. Use inline CSS for email client compatibility
3. Include fallback text versions
4. Test across different email clients
5. Optimize images and keep file sizes small
6. Use semantic HTML structure
7. Include preview text for better inbox display
`;

    await fs.writeFile(readmePath, readmeContent, 'utf8');
    console.log(chalk.green('✅ Created README.md'));
  }

  private async createExampleTemplates(examplesDir: string, force: boolean): Promise<void> {
    // Create a simple welcome template example
    const welcomeTemplate = `<!DOCTYPE html>
<html lang="{{lang}}" dir="{{dir}}">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{subject}}</title>
    <style>
        :root {
            --primary-color: #007bff;
            --bg-color: #ffffff;
            --text-color: #333333;
            --border-color: #e9ecef;
        }
        
        @media (prefers-color-scheme: dark) {
            :root {
                --bg-color: #1a1a1a;
                --text-color: #ffffff;
                --border-color: #444444;
            }
        }
        
        body {
            margin: 0;
            padding: 0;
            font-family: Arial, sans-serif;
            background-color: var(--bg-color);
            color: var(--text-color);
        }
        
        .container {
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
        }
        
        .header {
            text-align: center;
            padding: 20px 0;
        }
        
        .content {
            padding: 20px;
            border: 1px solid var(--border-color);
            border-radius: 8px;
        }
        
        .button {
            display: inline-block;
            padding: 12px 24px;
            background-color: var(--primary-color);
            color: white !important;
            text-decoration: none;
            border-radius: 4px;
            margin: 20px 0;
        }
        
        @media only screen and (max-width: 600px) {
            .container {
                padding: 10px;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>{{appName}}</h1>
        </div>
        <div class="content">
            <h2>Welcome, {{name}}!</h2>
            <p>Thank you for joining {{appName}}. We're excited to have you on board!</p>
            <p>To get started, please verify your email address by clicking the button below:</p>
            <div style="text-align: center;">
                <a href="{{verificationUrl}}" class="button">Verify Email Address</a>
            </div>
            <p>If you didn't create an account, you can safely ignore this email.</p>
            <p>Best regards,<br>The {{appName}} Team</p>
        </div>
    </div>
</body>
</html>`;

    const welcomePath = path.join(examplesDir, 'welcome.hbs');
    if (!await fs.pathExists(welcomePath) || force) {
      await fs.writeFile(welcomePath, welcomeTemplate, 'utf8');
      console.log(chalk.green('✅ Created examples/welcome.hbs'));
    }
  }

  private async createPartials(partialsDir: string, force: boolean): Promise<void> {
    // Create header partial
    const headerPartial = `<div style="text-align: center; padding: 20px 0; border-bottom: 1px solid var(--border-color);">
    <h1 style="margin: 0; color: var(--primary-color);">{{appName}}</h1>
    {{#if tagline}}
    <p style="margin: 5px 0 0 0; color: #666; font-size: 14px;">{{tagline}}</p>
    {{/if}}
</div>`;

    const headerPath = path.join(partialsDir, 'header.hbs');
    if (!await fs.pathExists(headerPath) || force) {
      await fs.writeFile(headerPath, headerPartial, 'utf8');
      console.log(chalk.green('✅ Created partials/header.hbs'));
    }

    // Create footer partial
    const footerPartial = `<div style="text-align: center; padding: 20px 0; border-top: 1px solid var(--border-color); margin-top: 30px; font-size: 12px; color: #666;">
    <p>{{appName}} | {{appAddress}}</p>
    {{#if unsubscribeUrl}}
    <p><a href="{{unsubscribeUrl}}" style="color: #666;">Unsubscribe</a></p>
    {{/if}}
    <p>© {{currentYear}} {{appName}}. All rights reserved.</p>
</div>`;

    const footerPath = path.join(partialsDir, 'footer.hbs');
    if (!await fs.pathExists(footerPath) || force) {
      await fs.writeFile(footerPath, footerPartial, 'utf8');
      console.log(chalk.green('✅ Created partials/footer.hbs'));
    }
  }
}
