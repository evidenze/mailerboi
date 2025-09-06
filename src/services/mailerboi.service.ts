import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import * as handlebars from 'handlebars';
import * as fs from 'fs-extra';
import * as path from 'path';
import { htmlToText } from 'html-to-text';
import juice from 'juice';
import * as validator from 'validator';
import {
  EmailOptions,
  EmailSendResult,
  EmailTransportConfig,
  SMTPTransportConfig,
  APITransportConfig,
  MailerboiModuleOptions,
  BatchEmailOptions,
  EmailValidationResult,
  EmailContext,
} from '../interfaces';
import { BaseAPITransport, createAPITransport } from './api-transports';

/**
 * Core email service for Mailerboi
 */
@Injectable()
export class MailerboiService implements OnModuleInit {
  private readonly logger = new Logger(MailerboiService.name);
  private readonly smtpTransports = new Map<string, nodemailer.Transporter>();
  private readonly apiTransports = new Map<string, BaseAPITransport>();
  private readonly templateCache = new Map<string, handlebars.TemplateDelegate>();
  private defaultTransportName: string;
  private defaultTransportType: 'smtp' | 'api';
  private compiledHelpers = new Map<string, Function>();

  constructor(private readonly options: MailerboiModuleOptions) {
    this.registerHelpers();
  }

  /**
   * Initialize the module - setup transports and verify connections
   */
  async onModuleInit(): Promise<void> {
    await this.setupTransports();
    
    if (this.options.verifyConnection) {
      await this.verifyConnections();
    }

    this.logger.log('Mailerboi service initialized successfully');
  }

  /**
   * Send a single email
   */
  async sendEmail(emailOptions: EmailOptions): Promise<EmailSendResult> {
    try {
      const { transport, type } = this.getTransport(emailOptions.transport);

      if (this.options.preview) {
        return this.previewEmail(emailOptions);
      }

      let result: EmailSendResult;

      if (type === 'api') {
        // Handle API transport
        const apiTransport = transport as BaseAPITransport;
        const preparedOptions = await this.prepareEmailOptionsForAPI(emailOptions);
        result = await this.sendWithRetryAPI(apiTransport, preparedOptions);
      } else {
        // Handle SMTP transport
        const smtpTransport = transport as nodemailer.Transporter;
        const mailOptions = await this.prepareMailOptions(emailOptions);
        result = await this.sendWithRetrySMTP(smtpTransport, mailOptions);
      }

      this.logger.debug(`Email sent successfully via ${type.toUpperCase()}: ${result.messageId}`);
      return result;
      
    } catch (error) {
      this.logger.error(`Failed to send email: ${error.message}`, error.stack);
      
      return {
        success: false,
        error: error.message,
        transport: emailOptions.transport || this.defaultTransportName || 'default',
        timestamp: new Date(),
      };
    }
  }

  /**
   * Send batch emails
   */
  async sendBatchEmails(batchOptions: BatchEmailOptions): Promise<EmailSendResult[]> {
    const results: EmailSendResult[] = [];
    const batchSize = batchOptions.batchSize || 10;
    const batchDelay = batchOptions.batchDelay || 1000;

    for (let i = 0; i < batchOptions.recipients.length; i += batchSize) {
      const batch = batchOptions.recipients.slice(i, i + batchSize);
      
      const batchPromises = batch.map(async (recipient) => {
        const emailOptions: EmailOptions = {
          ...batchOptions.common,
          to: recipient.to,
          subject: recipient.subject || batchOptions.common?.subject || '',
          template: batchOptions.template,
          context: { ...batchOptions.common?.context, ...recipient.context },
        };

        return this.sendEmail(emailOptions);
      });

      const batchResults = await Promise.allSettled(batchPromises);
      
      batchResults.forEach((result) => {
        if (result.status === 'fulfilled') {
          results.push(result.value);
        } else {
          results.push({
            success: false,
            error: result.reason?.message || 'Unknown error',
            timestamp: new Date(),
          });
        }
      });

      // Add delay between batches
      if (i + batchSize < batchOptions.recipients.length && batchDelay > 0) {
        await this.delay(batchDelay);
      }
    }

    this.logger.log(`Batch email completed: ${results.filter(r => r.success).length}/${results.length} successful`);
    
    return results;
  }

  /**
   * Validate email address
   */
  validateEmail(email: string): EmailValidationResult {
    const result: EmailValidationResult = {
      valid: false,
      email: email.trim().toLowerCase(),
      errors: [],
      warnings: [],
    };

    // Basic format validation
    if (!validator.isEmail(result.email)) {
      result.errors.push('Invalid email format');
      return result;
    }

    // Extract domain
    const domain = result.email.split('@')[1];
    result.domain = domain;

    // Check for common typos in domains
    const commonDomains = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com'];
    const similarDomain = commonDomains.find(d => this.calculateSimilarity(domain, d) > 0.8);
    
    if (similarDomain && domain !== similarDomain) {
      result.warnings.push(`Did you mean ${similarDomain}?`);
    }

    result.valid = result.errors.length === 0;
    return result;
  }

  /**
   * Test email connection
   */
  async testConnection(transportName?: string): Promise<boolean> {
    try {
      const { transport, type } = this.getTransport(transportName);
      
      if (type === 'api') {
        const apiTransport = transport as BaseAPITransport;
        return await apiTransport.testConnection();
      } else {
        const smtpTransport = transport as nodemailer.Transporter;
        await smtpTransport.verify();
        return true;
      }
    } catch (error) {
      this.logger.error(`Connection test failed: ${error.message}`);
      return false;
    }
  }

  /**
   * Get template preview
   */
  async getTemplatePreview(templateName: string, context: EmailContext = {}): Promise<{ html: string; text: string }> {
    const template = await this.loadTemplate(templateName);
    const html = template({ ...this.options.globalContext, ...context });
    const inlinedHtml = juice(html);
    const text = htmlToText(inlinedHtml, {
      wordwrap: 80,
      preserveNewlines: true,
    });

    return { html: inlinedHtml, text };
  }

  /**
   * Clear template cache
   */
  clearTemplateCache(): void {
    this.templateCache.clear();
    this.logger.debug('Template cache cleared');
  }

  /**
   * Setup email transports
   */
  private async setupTransports(): Promise<void> {
    const transportConfigs = Array.isArray(this.options.transports) 
      ? this.options.transports 
      : [this.options.transports];

    for (const config of transportConfigs) {
      const name = config.name || 'default';
      
      if (config.type === 'api') {
        // Create API transport
        const apiTransport = createAPITransport(config as APITransportConfig);
        this.apiTransports.set(name, apiTransport);
        
        if (!this.defaultTransportName || name === 'default') {
          this.defaultTransportName = name;
          this.defaultTransportType = 'api';
        }
      } else {
        // Create SMTP transport (default behavior for configs without type or type: 'smtp')
        const smtpConfig = config as SMTPTransportConfig;
        const transport = nodemailer.createTransport({
          host: smtpConfig.host,
          port: smtpConfig.port,
          secure: smtpConfig.secure,
          auth: smtpConfig.auth,
          pool: smtpConfig.pool,
          maxConnections: smtpConfig.maxConnections,
          maxMessages: smtpConfig.maxMessages,
          connectionTimeout: smtpConfig.connectionTimeout,
          socketTimeout: smtpConfig.socketTimeout,
          ...smtpConfig.options,
        } as any);

        this.smtpTransports.set(name, transport);
        
        if (!this.defaultTransportName || name === 'default') {
          this.defaultTransportName = name;
          this.defaultTransportType = 'smtp';
        }
      }
    }

    const totalTransports = this.smtpTransports.size + this.apiTransports.size;
    this.logger.debug(`Setup ${totalTransports} email transport(s) (${this.smtpTransports.size} SMTP, ${this.apiTransports.size} API)`);
  }

  /**
   * Verify all transport connections
   */
  private async verifyConnections(): Promise<void> {
    const smtpPromises = Array.from(this.smtpTransports.entries()).map(async ([name, transport]) => {
      try {
        await transport.verify();
        this.logger.debug(`SMTP transport '${name}' connection verified`);
      } catch (error) {
        this.logger.warn(`SMTP transport '${name}' connection failed: ${error.message}`);
      }
    });

    const apiPromises = Array.from(this.apiTransports.entries()).map(async ([name, transport]) => {
      try {
        const isConnected = await transport.testConnection();
        if (isConnected) {
          this.logger.debug(`API transport '${name}' connection verified`);
        } else {
          this.logger.warn(`API transport '${name}' connection failed`);
        }
      } catch (error) {
        this.logger.warn(`API transport '${name}' connection failed: ${error.message}`);
      }
    });

    await Promise.allSettled([...smtpPromises, ...apiPromises]);
  }

  /**
   * Get transport by name or default
   */
  private getTransport(name?: string): { transport: nodemailer.Transporter | BaseAPITransport; type: 'smtp' | 'api' } {
    const transportName = name || this.defaultTransportName;
    
    if (!transportName) {
      throw new Error('No default transport configured');
    }

    // Check SMTP transports first
    const smtpTransport = this.smtpTransports.get(transportName);
    if (smtpTransport) {
      return { transport: smtpTransport, type: 'smtp' };
    }

    // Check API transports
    const apiTransport = this.apiTransports.get(transportName);
    if (apiTransport) {
      return { transport: apiTransport, type: 'api' };
    }

    throw new Error(`Transport '${transportName}' not found`);
  }

  /**
   * Prepare mail options for nodemailer
   */
  private async prepareMailOptions(emailOptions: EmailOptions): Promise<any> {
    const mailOptions: any = {
      to: this.formatRecipients(emailOptions.to),
      subject: emailOptions.subject,
      from: emailOptions.from || this.options.defaults?.from,
      replyTo: emailOptions.replyTo || this.options.defaults?.replyTo,
      cc: emailOptions.cc ? this.formatRecipients(emailOptions.cc) : undefined,
      bcc: emailOptions.bcc ? this.formatRecipients(emailOptions.bcc) : undefined,
      attachments: emailOptions.attachments,
      headers: { ...this.options.defaults?.headers, ...emailOptions.headers },
      priority: emailOptions.priority || 'normal',
    };

    // Handle template or direct content
    if (emailOptions.template) {
      const { html, text } = await this.getTemplatePreview(emailOptions.template, emailOptions.context);
      mailOptions.html = html;
      mailOptions.text = text;
    } else {
      mailOptions.html = emailOptions.html;
      mailOptions.text = emailOptions.text;
      
      // Generate text version from HTML if not provided
      if (emailOptions.html && !emailOptions.text) {
        mailOptions.text = htmlToText(emailOptions.html, {
          wordwrap: 80,
          preserveNewlines: true,
        });
      }
    }

    return mailOptions;
  }

  /**
   * Load and compile template
   */
  private async loadTemplate(templateName: string): Promise<handlebars.TemplateDelegate> {
    const cacheKey = templateName;
    
    if (this.options.template?.cache && this.templateCache.has(cacheKey)) {
      return this.templateCache.get(cacheKey);
    }

    const templateDir = this.options.template?.dir || path.join(process.cwd(), 'templates');
    const extension = this.options.template?.extension || '.hbs';
    const templatePath = path.join(templateDir, `${templateName}${extension}`);

    if (!await fs.pathExists(templatePath)) {
      throw new Error(`Template '${templateName}' not found at ${templatePath}`);
    }

    const templateContent = await fs.readFile(templatePath, 'utf8');
    const template = handlebars.compile(templateContent);

    if (this.options.template?.cache) {
      this.templateCache.set(cacheKey, template);
    }

    return template;
  }

  /**
   * Register Handlebars helpers
   */
  private registerHelpers(): void {
    // Built-in helpers
    handlebars.registerHelper('formatDate', (date: Date, format: string) => {
      return new Intl.DateTimeFormat('en-US', { 
        dateStyle: format === 'short' ? 'short' : 'long' 
      }).format(new Date(date));
    });

    handlebars.registerHelper('formatCurrency', (amount: number, currency = 'USD') => {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency,
      }).format(amount);
    });

    handlebars.registerHelper('uppercase', (str: string) => str?.toUpperCase());
    handlebars.registerHelper('lowercase', (str: string) => str?.toLowerCase());
    handlebars.registerHelper('capitalize', (str: string) => 
      str?.charAt(0).toUpperCase() + str?.slice(1).toLowerCase()
    );

    // Register custom helpers from options
    if (this.options.template?.options?.helpers) {
      Object.entries(this.options.template.options.helpers).forEach(([name, helper]) => {
        handlebars.registerHelper(name, helper as any);
      });
    }
  }

  /**
   * Format recipients for nodemailer
   */
  private formatRecipients(recipients: any): string | string[] {
    if (typeof recipients === 'string') {
      return recipients;
    }
    
    if (Array.isArray(recipients)) {
      return recipients.map(r => typeof r === 'string' ? r : `${r.name} <${r.email}>`);
    }
    
    return `${recipients.name} <${recipients.email}>`;
  }

  /**
   * Send email with retry logic (SMTP)
   */
  private async sendWithRetrySMTP(transport: nodemailer.Transporter, mailOptions: any): Promise<EmailSendResult> {
    const maxAttempts = this.options.retry?.attempts || 3;
    const retryDelay = this.options.retry?.delay || 1000;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const result = await transport.sendMail(mailOptions);
        return {
          success: true,
          messageId: result.messageId,
          response: result.response,
          transport: 'smtp',
          timestamp: new Date(),
        };
      } catch (error) {
        if (attempt === maxAttempts) {
          throw error;
        }
        
        this.logger.warn(`SMTP send attempt ${attempt} failed, retrying in ${retryDelay}ms: ${error.message}`);
        await this.delay(retryDelay * attempt);
      }
    }
  }

  /**
   * Send email with retry logic (API)
   */
  private async sendWithRetryAPI(transport: BaseAPITransport, emailOptions: EmailOptions): Promise<EmailSendResult> {
    const maxAttempts = this.options.retry?.attempts || 3;
    const retryDelay = this.options.retry?.delay || 1000;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await transport.sendEmail(emailOptions);
      } catch (error) {
        if (attempt === maxAttempts) {
          throw error;
        }
        
        this.logger.warn(`API send attempt ${attempt} failed, retrying in ${retryDelay}ms: ${error.message}`);
        await this.delay(retryDelay * attempt);
      }
    }
  }

  /**
   * Prepare email options for API transport
   */
  private async prepareEmailOptionsForAPI(emailOptions: EmailOptions): Promise<EmailOptions> {
    const prepared: EmailOptions = {
      ...emailOptions,
      from: emailOptions.from || this.options.defaults?.from,
      replyTo: emailOptions.replyTo || this.options.defaults?.replyTo,
    };

    // Handle template rendering
    if (emailOptions.template) {
      const { html, text } = await this.getTemplatePreview(emailOptions.template, emailOptions.context);
      prepared.html = html;
      prepared.text = text;
    } else if (emailOptions.html && !emailOptions.text) {
      // Generate text version from HTML if not provided
      prepared.text = htmlToText(emailOptions.html, {
        wordwrap: 130,
        selectors: [
          { selector: 'a', options: { hideLinkHrefIfSameAsText: true } },
          { selector: 'img', options: { linkBrackets: false } },
        ],
      });
    }

    return prepared;
  }

  /**
   * Send email with retry logic (legacy method for backward compatibility)
   */
  private async sendWithRetry(transport: nodemailer.Transporter, mailOptions: any): Promise<any> {
    const maxAttempts = this.options.retry?.attempts || 3;
    const retryDelay = this.options.retry?.delay || 1000;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await transport.sendMail(mailOptions);
      } catch (error) {
        if (attempt === maxAttempts) {
          throw error;
        }
        
        this.logger.warn(`Email send attempt ${attempt} failed, retrying in ${retryDelay}ms: ${error.message}`);
        await this.delay(retryDelay * attempt);
      }
    }
  }

  /**
   * Preview email (development mode)
   */
  private async previewEmail(emailOptions: EmailOptions): Promise<EmailSendResult> {
    let html = emailOptions.html;
    let text = emailOptions.text;

    // Render template if specified
    if (emailOptions.template) {
      const rendered = await this.getTemplatePreview(emailOptions.template, emailOptions.context);
      html = rendered.html;
      text = rendered.text;
    }

    this.logger.log('=== EMAIL PREVIEW ===');
    this.logger.log(`To: ${emailOptions.to}`);
    this.logger.log(`Subject: ${emailOptions.subject}`);
    this.logger.log(`From: ${emailOptions.from || this.options.defaults?.from}`);
    
    if (html) {
      this.logger.log('HTML Content:');
      this.logger.log(html.substring(0, 200) + '...');
    }
    
    if (text) {
      this.logger.log('Text Content:');
      this.logger.log(text.substring(0, 200) + '...');
    }
    
    this.logger.log('===================');

    return {
      success: true,
      messageId: `preview-${Date.now()}`,
      response: 'Email previewed successfully',
      transport: 'preview',
      timestamp: new Date(),
    };
  }

  /**
   * Calculate string similarity for email validation
   */
  private calculateSimilarity(str1: string, str2: string): number {
    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;
    
    if (longer.length === 0) return 1.0;
    
    const distance = this.levenshteinDistance(longer, shorter);
    return (longer.length - distance) / longer.length;
  }

  /**
   * Calculate Levenshtein distance
   */
  private levenshteinDistance(str1: string, str2: string): number {
    const matrix: number[][] = Array(str2.length + 1).fill(null).map(() => Array(str1.length + 1).fill(0));
    
    for (let i = 0; i <= str1.length; i++) matrix[0][i] = i;
    for (let j = 0; j <= str2.length; j++) matrix[j][0] = j;
    
    for (let j = 1; j <= str2.length; j++) {
      for (let i = 1; i <= str1.length; i++) {
        const substitutionCost = str1[i - 1] === str2[j - 1] ? 0 : 1;
        matrix[j][i] = Math.min(
          matrix[j][i - 1] + 1,
          matrix[j - 1][i] + 1,
          matrix[j - 1][i - 1] + substitutionCost
        );
      }
    }
    
    return matrix[str2.length][str1.length];
  }

  /**
   * Utility delay function
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
