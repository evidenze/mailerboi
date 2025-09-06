import { ModuleMetadata, Type } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

/**
 * SMTP transport configuration
 */
export interface SMTPTransportConfig {
  /** Transport type */
  type?: 'smtp';
  /** Transport name for identification */
  name?: string;
  /** SMTP host */
  host: string;
  /** SMTP port */
  port: number;
  /** Use secure connection (TLS) */
  secure?: boolean;
  /** Authentication credentials */
  auth?: {
    user: string;
    pass: string;
  };
  /** Connection pool settings */
  pool?: boolean;
  /** Maximum number of connections */
  maxConnections?: number;
  /** Maximum messages per connection */
  maxMessages?: number;
  /** Connection timeout in milliseconds */
  connectionTimeout?: number;
  /** Socket timeout in milliseconds */
  socketTimeout?: number;
  /** Additional nodemailer options */
  options?: nodemailer.TransportOptions;
}

/**
 * API transport configuration for HTTP-based email services
 */
export interface APITransportConfig {
  /** Transport type */
  type: 'api';
  /** Transport name for identification */
  name?: string;
  /** API provider */
  provider: 'zeptomail' | 'mailtrap' | 'sendgrid' | 'mailgun' | 'postmark' | 'custom';
  /** API endpoint URL (for custom providers) */
  apiUrl?: string;
  /** API key for authentication */
  apiKey: string;
  /** Additional API credentials */
  credentials?: {
    domain?: string; // For Mailgun
    username?: string; // For some providers
    secret?: string; // Additional secret
    region?: string; // For regional APIs
  };
  /** Request timeout in milliseconds */
  timeout?: number;
  /** Retry configuration */
  retries?: number;
  /** Rate limiting */
  rateLimit?: {
    requestsPerSecond?: number;
    requestsPerMinute?: number;
  };
  /** Custom headers */
  headers?: Record<string, string>;
}

/**
 * Union type for all transport configurations
 */
export type EmailTransportConfig = SMTPTransportConfig | APITransportConfig;

/**
 * Email sender information
 */
export interface EmailSender {
  name?: string;
  email: string;
}

/**
 * Email recipient information
 */
export interface EmailRecipient {
  name?: string;
  email: string;
}

/**
 * Email attachment
 */
export interface EmailAttachment {
  filename?: string;
  content?: string | Buffer;
  path?: string;
  contentType?: string;
  cid?: string;
  encoding?: string;
}

/**
 * Email template context
 */
export interface EmailContext {
  [key: string]: any;
}

/**
 * Email options for sending
 */
export interface EmailOptions {
  /** Email recipients */
  to: string | EmailRecipient | (string | EmailRecipient)[];
  /** Email subject */
  subject: string;
  /** Template name to use */
  template?: string;
  /** Template context/variables */
  context?: EmailContext;
  /** HTML content (if not using template) */
  html?: string;
  /** Plain text content (if not using template) */
  text?: string;
  /** Email sender (overrides default) */
  from?: string | EmailSender;
  /** CC recipients */
  cc?: string | EmailRecipient | (string | EmailRecipient)[];
  /** BCC recipients */
  bcc?: string | EmailRecipient | (string | EmailRecipient)[];
  /** Reply-to address */
  replyTo?: string | EmailSender;
  /** Email attachments */
  attachments?: EmailAttachment[];
  /** Custom headers */
  headers?: { [key: string]: string };
  /** Email priority */
  priority?: 'high' | 'normal' | 'low';
  /** Transport to use (if multiple configured) */
  transport?: string;
}

/**
 * Batch email options
 */
export interface BatchEmailOptions {
  /** Template name */
  template: string;
  /** Batch of recipients with individual contexts */
  recipients: Array<{
    to: string | EmailRecipient;
    context?: EmailContext;
    subject?: string;
  }>;
  /** Common email options */
  common?: Partial<EmailOptions>;
  /** Batch size for processing */
  batchSize?: number;
  /** Delay between batches (ms) */
  batchDelay?: number;
}

/**
 * Email queue job options
 */
export interface EmailQueueOptions {
  /** Job delay in milliseconds */
  delay?: number;
  /** Number of retry attempts */
  attempts?: number;
  /** Backoff strategy */
  backoff?: {
    type: 'fixed' | 'exponential';
    delay: number;
  };
  /** Job priority */
  priority?: number;
  /** Job removal options */
  removeOnComplete?: number;
  removeOnFail?: number;
}

/**
 * Template configuration
 */
export interface TemplateConfig {
  /** Template directory path */
  dir: string;
  /** Template file extension */
  extension?: string;
  /** Enable template caching */
  cache?: boolean;
  /** Handlebars options */
  options?: {
    helpers?: { [name: string]: Function };
    partials?: { [name: string]: string };
  };
}

/**
 * Rate limiting configuration
 */
export interface RateLimitConfig {
  /** Maximum emails per window */
  max: number;
  /** Time window in milliseconds */
  windowMs: number;
  /** Skip successful emails from rate limiting */
  skipSuccessful?: boolean;
}

/**
 * Webhook configuration
 */
export interface WebhookConfig {
  /** Webhook URL */
  url: string;
  /** Events to listen for */
  events: ('delivered' | 'opened' | 'clicked' | 'bounced' | 'complained')[];
  /** Secret for webhook verification */
  secret?: string;
}

/**
 * Main module configuration
 */
export interface MailerboiModuleOptions {
  /** Email transport configurations */
  transports: EmailTransportConfig | EmailTransportConfig[];
  /** Default sender information */
  defaults?: {
    from?: string | EmailSender;
    replyTo?: string | EmailSender;
    headers?: { [key: string]: string };
  };
  /** Template configuration */
  template?: TemplateConfig;
  /** Preview mode (logs instead of sending) */
  preview?: boolean;
  /** Rate limiting configuration */
  rateLimit?: RateLimitConfig;
  /** Webhook configuration */
  webhook?: WebhookConfig;
  /** Global context available to all templates */
  globalContext?: EmailContext;
  /** Enable connection verification on startup */
  verifyConnection?: boolean;
  /** Retry configuration for failed sends */
  retry?: {
    attempts: number;
    delay: number;
  };
}

/**
 * Async module options
 */
export interface MailerboiOptionsFactory {
  createMailerboiOptions(): Promise<MailerboiModuleOptions> | MailerboiModuleOptions;
}

/**
 * Async module configuration
 */
export interface MailerboiModuleAsyncOptions extends Pick<ModuleMetadata, 'imports'> {
  useExisting?: Type<MailerboiOptionsFactory>;
  useClass?: Type<MailerboiOptionsFactory>;
  useFactory?: (...args: any[]) => Promise<MailerboiModuleOptions> | MailerboiModuleOptions;
  inject?: any[];
}

/**
 * Email send result
 */
export interface EmailSendResult {
  /** Whether the email was sent successfully */
  success: boolean;
  /** Email message ID */
  messageId?: string;
  /** Response from the email server */
  response?: string;
  /** Error information if failed */
  error?: string;
  /** Transport used */
  transport?: string;
  /** Timestamp */
  timestamp: Date;
}

/**
 * Template types for CLI generation
 */
export type TemplateType = 
  | 'welcome'
  | 'password-reset'
  | 'order-confirmation'
  | 'newsletter'
  | 'notification'
  | 'two-factor'
  | 'account-deletion'
  | 'invoice';

/**
 * CLI template generation options
 */
export interface GenerateTemplateOptions {
  type: TemplateType;
  name?: string;
  outputDir?: string;
  force?: boolean;
  includeText?: boolean;
  includeStyles?: boolean;
}

/**
 * Template metadata
 */
export interface TemplateMetadata {
  name: string;
  description: string;
  variables: string[];
  category: 'transactional' | 'marketing' | 'system';
  responsive: boolean;
  darkMode: boolean;
  rtl: boolean;
}

/**
 * Email validation result
 */
export interface EmailValidationResult {
  valid: boolean;
  email: string;
  domain?: string;
  errors?: string[];
  warnings?: string[];
}
