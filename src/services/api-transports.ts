import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { EmailOptions, EmailSendResult, APITransportConfig } from '../interfaces';

// Node.js FormData polyfill for Mailgun
const FormData = require('form-data');

/**
 * Base class for API-based email transports
 */
export abstract class BaseAPITransport {
  protected client: AxiosInstance;
  protected config: APITransportConfig;

  constructor(config: APITransportConfig) {
    this.config = config;
    this.client = axios.create({
      timeout: config.timeout || 30000,
      headers: {
        'Content-Type': 'application/json',
        ...config.headers,
      },
    });
  }

  abstract sendEmail(options: EmailOptions): Promise<EmailSendResult>;
  abstract testConnection(): Promise<boolean>;

  protected formatRecipients(recipients: any): string[] {
    if (!recipients) return [];
    
    if (typeof recipients === 'string') {
      return [recipients];
    }
    
    if (Array.isArray(recipients)) {
      return recipients.map(r => typeof r === 'string' ? r : r.email);
    }
    
    return [typeof recipients === 'object' ? recipients.email : recipients];
  }

  protected extractEmail(recipient: any): string {
    return typeof recipient === 'string' ? recipient : recipient.email;
  }

  protected extractName(recipient: any): string | undefined {
    return typeof recipient === 'object' ? recipient.name : undefined;
  }

  protected handleError(error: any, provider: string): EmailSendResult {
    let errorMessage = `${provider} API error: ${error.message}`;
    
    // Add more details for debugging
    if (error.response) {
      errorMessage += ` (Status: ${error.response.status})`;
      if (error.response.data) {
        errorMessage += ` - ${JSON.stringify(error.response.data)}`;
      }
    }
    
    return {
      success: false,
      error: errorMessage,
      transport: this.config.name || provider,
      timestamp: new Date(),
    };
  }
}

/**
 * ZeptoMail API transport
 */
export class ZeptoMailTransport extends BaseAPITransport {
  constructor(config: APITransportConfig) {
    super(config);
    this.client.defaults.baseURL = 'https://api.zeptomail.com/v1.1';
    this.client.defaults.headers['Authorization'] = `Zoho-enczapikey ${config.apiKey}`;
  }

  async sendEmail(options: EmailOptions): Promise<EmailSendResult> {
    try {
      // Clean payload - remove undefined values
      const payload: any = {
        from: this.formatSender(options.from),
        to: this.formatZeptoRecipients(options.to),
        subject: options.subject,
        track_clicks: true,
        track_opens: true,
      };

      // Only add optional fields if they exist
      if (options.cc) {
        payload.cc = this.formatZeptoRecipients(options.cc);
      }
      if (options.bcc) {
        payload.bcc = this.formatZeptoRecipients(options.bcc);
      }
      if (options.replyTo) {
        payload.reply_to = [this.formatSender(options.replyTo)];
      }
      if (options.html) {
        payload.htmlbody = options.html;
      }
      if (options.text) {
        payload.textbody = options.text;
      }
      if (options.attachments && options.attachments.length > 0) {
        payload.attachments = this.formatAttachments(options.attachments);
      }

      const response: AxiosResponse = await this.client.post('/email', payload);

      return {
        success: true,
        messageId: response.data.data?.[0]?.message_id,
        response: JSON.stringify(response.data),
        transport: this.config.name || 'zeptomail',
        timestamp: new Date(),
      };
    } catch (error: any) {
      return this.handleError(error, 'ZeptoMail');
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      await this.client.get('/email/template');
      return true;
    } catch {
      return false;
    }
  }

  private formatSender(sender: any) {
    if (typeof sender === 'string') {
      return { address: sender };
    }
    return {
      address: sender.email || sender.address,
      name: sender.name,
    };
  }

  private formatZeptoRecipients(recipients: any) {
    const formatted = this.formatRecipients(recipients);
    return formatted.map(email => {
      // ZeptoMail expects email_address wrapper objects
      return {
        email_address: {
          address: email,
          name: this.extractName(recipients),
        }
      };
    });
  }

  private formatAttachments(attachments: any[]) {
    return attachments.map(att => ({
      content: att.content,
      mime_type: att.contentType,
      name: att.filename,
    }));
  }
}

/**
 * Mailtrap API transport
 */
export class MailtrapTransport extends BaseAPITransport {
  constructor(config: APITransportConfig) {
    super(config);
    this.client.defaults.baseURL = 'https://send.api.mailtrap.io/api';
    this.client.defaults.headers['Authorization'] = `Bearer ${config.apiKey}`;
  }

  async sendEmail(options: EmailOptions): Promise<EmailSendResult> {
    try {
      const payload = {
        from: this.formatSender(options.from),
        to: this.formatMailtrapRecipients(options.to),
        cc: options.cc ? this.formatMailtrapRecipients(options.cc) : undefined,
        bcc: options.bcc ? this.formatMailtrapRecipients(options.bcc) : undefined,
        reply_to: options.replyTo ? [this.formatSender(options.replyTo)] : undefined,
        subject: options.subject,
        html: options.html,
        text: options.text,
        attachments: options.attachments ? this.formatAttachments(options.attachments) : undefined,
        headers: options.headers,
      };

      const response: AxiosResponse = await this.client.post('/send', payload);

      return {
        success: true,
        messageId: response.data.message_ids?.[0],
        response: JSON.stringify(response.data),
        transport: this.config.name || 'mailtrap',
        timestamp: new Date(),
      };
    } catch (error: any) {
      return this.handleError(error, 'Mailtrap');
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      // Mailtrap doesn't have a dedicated test endpoint, so we'll try to get account info
      await this.client.get('/accounts');
      return true;
    } catch {
      return false;
    }
  }

  private formatSender(sender: any) {
    if (typeof sender === 'string') {
      return { email: sender };
    }
    return {
      email: sender.email,
      name: sender.name,
    };
  }

  private formatMailtrapRecipients(recipients: any) {
    const formatted = this.formatRecipients(recipients);
    return formatted.map(email => ({
      email,
      name: this.extractName(recipients),
    }));
  }

  private formatAttachments(attachments: any[]) {
    return attachments.map(att => ({
      content: att.content,
      type: att.contentType,
      filename: att.filename,
      disposition: 'attachment',
    }));
  }
}

/**
 * SendGrid API transport
 */
export class SendGridTransport extends BaseAPITransport {
  constructor(config: APITransportConfig) {
    super(config);
    this.client.defaults.baseURL = 'https://api.sendgrid.com/v3';
    this.client.defaults.headers['Authorization'] = `Bearer ${config.apiKey}`;
  }

  async sendEmail(options: EmailOptions): Promise<EmailSendResult> {
    try {
      const payload = {
        personalizations: [{
          to: this.formatSendGridRecipients(options.to),
          cc: options.cc ? this.formatSendGridRecipients(options.cc) : undefined,
          bcc: options.bcc ? this.formatSendGridRecipients(options.bcc) : undefined,
          subject: options.subject,
        }],
        from: this.formatSender(options.from),
        reply_to: options.replyTo ? this.formatSender(options.replyTo) : undefined,
        content: [
          ...(options.text ? [{ type: 'text/plain', value: options.text }] : []),
          ...(options.html ? [{ type: 'text/html', value: options.html }] : []),
        ],
        attachments: options.attachments ? this.formatAttachments(options.attachments) : undefined,
        headers: options.headers,
        tracking_settings: {
          click_tracking: { enable: true },
          open_tracking: { enable: true },
        },
      };

      const response: AxiosResponse = await this.client.post('/mail/send', payload);

      return {
        success: true,
        messageId: response.headers['x-message-id'],
        response: 'Email sent successfully',
        transport: this.config.name || 'sendgrid',
        timestamp: new Date(),
      };
    } catch (error: any) {
      return this.handleError(error, 'SendGrid');
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      await this.client.get('/user/profile');
      return true;
    } catch {
      return false;
    }
  }

  private formatSender(sender: any) {
    if (typeof sender === 'string') {
      return { email: sender };
    }
    return {
      email: sender.email,
      name: sender.name,
    };
  }

  private formatSendGridRecipients(recipients: any) {
    const formatted = this.formatRecipients(recipients);
    return formatted.map(email => ({
      email,
      name: this.extractName(recipients),
    }));
  }

  private formatAttachments(attachments: any[]) {
    return attachments.map(att => ({
      content: Buffer.from(att.content).toString('base64'),
      type: att.contentType,
      filename: att.filename,
      disposition: 'attachment',
    }));
  }
}

/**
 * Mailgun API transport
 */
export class MailgunTransport extends BaseAPITransport {
  constructor(config: APITransportConfig) {
    super(config);
    const region = config.credentials?.region === 'eu' ? 'eu' : 'us';
    this.client.defaults.baseURL = `https://api.${region === 'eu' ? 'eu.' : ''}mailgun.net/v3`;
    this.client.defaults.auth = {
      username: 'api',
      password: config.apiKey,
    };
  }

  async sendEmail(options: EmailOptions): Promise<EmailSendResult> {
    try {
      const formData = new FormData();
      
      formData.append('from', this.formatSender(options.from));
      this.formatRecipients(options.to).forEach(email => formData.append('to', email));
      
      if (options.cc) {
        this.formatRecipients(options.cc).forEach(email => formData.append('cc', email));
      }
      
      if (options.bcc) {
        this.formatRecipients(options.bcc).forEach(email => formData.append('bcc', email));
      }
      
      formData.append('subject', options.subject);
      
      if (options.html) formData.append('html', options.html);
      if (options.text) formData.append('text', options.text);
      
      const domain = this.config.credentials?.domain;
      if (!domain) {
        throw new Error('Mailgun domain is required');
      }

      const response: AxiosResponse = await this.client.post(`/${domain}/messages`, formData);

      return {
        success: true,
        messageId: response.data.id,
        response: response.data.message,
        transport: this.config.name || 'mailgun',
        timestamp: new Date(),
      };
    } catch (error: any) {
      return this.handleError(error, 'Mailgun');
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      const domain = this.config.credentials?.domain;
      if (!domain) return false;
      
      await this.client.get(`/${domain}/stats/total`);
      return true;
    } catch {
      return false;
    }
  }

  private formatSender(sender: any): string {
    if (typeof sender === 'string') {
      return sender;
    }
    return sender.name ? `${sender.name} <${sender.email}>` : sender.email;
  }
}

/**
 * Postmark API transport
 */
export class PostmarkTransport extends BaseAPITransport {
  constructor(config: APITransportConfig) {
    super(config);
    this.client.defaults.baseURL = 'https://api.postmarkapp.com';
    this.client.defaults.headers['X-Postmark-Server-Token'] = config.apiKey;
  }

  async sendEmail(options: EmailOptions): Promise<EmailSendResult> {
    try {
      const payload = {
        From: this.formatSender(options.from),
        To: this.formatRecipients(options.to).join(','),
        Cc: options.cc ? this.formatRecipients(options.cc).join(',') : undefined,
        Bcc: options.bcc ? this.formatRecipients(options.bcc).join(',') : undefined,
        ReplyTo: options.replyTo ? this.formatSender(options.replyTo) : undefined,
        Subject: options.subject,
        HtmlBody: options.html,
        TextBody: options.text,
        Attachments: options.attachments ? this.formatAttachments(options.attachments) : undefined,
        Headers: options.headers ? Object.entries(options.headers).map(([name, value]) => ({ Name: name, Value: value })) : undefined,
        TrackOpens: true,
        TrackLinks: 'HtmlAndText',
      };

      const response: AxiosResponse = await this.client.post('/email', payload);

      return {
        success: true,
        messageId: response.data.MessageID,
        response: response.data.Message,
        transport: this.config.name || 'postmark',
        timestamp: new Date(),
      };
    } catch (error: any) {
      return this.handleError(error, 'Postmark');
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      await this.client.get('/server');
      return true;
    } catch {
      return false;
    }
  }

  private formatSender(sender: any): string {
    if (typeof sender === 'string') {
      return sender;
    }
    return sender.name ? `${sender.name} <${sender.email}>` : sender.email;
  }

  private formatAttachments(attachments: any[]) {
    return attachments.map(att => ({
      Name: att.filename,
      Content: Buffer.from(att.content).toString('base64'),
      ContentType: att.contentType,
    }));
  }
}

/**
 * Factory function to create API transports
 */
export function createAPITransport(config: APITransportConfig): BaseAPITransport {
  switch (config.provider) {
    case 'zeptomail':
      return new ZeptoMailTransport(config);
    case 'mailtrap':
      return new MailtrapTransport(config);
    case 'sendgrid':
      return new SendGridTransport(config);
    case 'mailgun':
      return new MailgunTransport(config);
    case 'postmark':
      return new PostmarkTransport(config);
    case 'custom':
      throw new Error('Custom API transport not implemented yet');
    default:
      throw new Error(`Unsupported API provider: ${config.provider}`);
  }
}
