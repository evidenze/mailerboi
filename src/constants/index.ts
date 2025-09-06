/**
 * Module constants
 */
export const MAILERBOI_MODULE_OPTIONS = 'MAILERBOI_MODULE_OPTIONS';

/**
 * Default template directory
 */
export const DEFAULT_TEMPLATE_DIR = 'templates';

/**
 * Default template extension
 */
export const DEFAULT_TEMPLATE_EXTENSION = '.hbs';

/**
 * Supported template types
 */
export const TEMPLATE_TYPES = [
  'welcome',
  'password-reset',
  'order-confirmation',
  'newsletter',
  'notification',
  'two-factor',
  'account-deletion',
  'invoice',
] as const;

/**
 * Email priorities
 */
export const EMAIL_PRIORITIES = ['high', 'normal', 'low'] as const;

/**
 * Common SMTP ports
 */
export const SMTP_PORTS = {
  SECURE: 465,
  STARTTLS: 587,
  INSECURE: 25,
} as const;

/**
 * Popular email providers configurations
 */
export const EMAIL_PROVIDERS = {
  GMAIL: {
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
  },
  SENDGRID: {
    host: 'smtp.sendgrid.net',
    port: 587,
    secure: false,
  },
  MAILGUN: {
    host: 'smtp.mailgun.org',
    port: 587,
    secure: false,
  },
  POSTMARK: {
    host: 'smtp.postmarkapp.com',
    port: 587,
    secure: false,
  },
  SES: {
    host: 'email-smtp.us-east-1.amazonaws.com',
    port: 587,
    secure: false,
  },
} as const;
