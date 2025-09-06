/**
 * Template helper utilities for Handlebars
 */
export class TemplateHelpers {
  /**
   * Get all available Handlebars helpers
   */
  static getHelpers(): Record<string, Function> {
    return {
      // Date formatting helpers
      formatDate: this.formatDate,
      formatTime: this.formatTime,
      formatDateTime: this.formatDateTime,
      relativeTime: this.relativeTime,
      
      // Currency and number formatting
      formatCurrency: this.formatCurrency,
      formatNumber: this.formatNumber,
      formatPercent: this.formatPercent,
      
      // String manipulation
      uppercase: this.uppercase,
      lowercase: this.lowercase,
      capitalize: this.capitalize,
      truncate: this.truncate,
      pluralize: this.pluralize,
      
      // Conditional helpers
      ifEquals: this.ifEquals,
      ifNotEquals: this.ifNotEquals,
      ifGreater: this.ifGreater,
      ifLess: this.ifLess,
      
      // Array helpers
      each: this.each,
      getLength: this.getLength,
      join: this.join,
      
      // URL helpers
      urlEncode: this.urlEncode,
      addParam: this.addParam,
      
      // Email specific helpers
      obfuscateEmail: this.obfuscateEmail,
      avatar: this.avatar,
      previewText: this.previewText,
    };
  }

  /**
   * Format date with locale support
   */
  static formatDate(date: string | Date, format = 'short', locale = 'en-US'): string {
    if (!date) return '';
    
    const dateObj = new Date(date);
    if (isNaN(dateObj.getTime())) return date.toString();

    const options: Intl.DateTimeFormatOptions = {};
    
    switch (format) {
      case 'short':
        options.dateStyle = 'short';
        break;
      case 'medium':
        options.dateStyle = 'medium';
        break;
      case 'long':
        options.dateStyle = 'long';
        break;
      case 'full':
        options.dateStyle = 'full';
        break;
      default:
        options.dateStyle = 'short';
    }

    return new Intl.DateTimeFormat(locale, options).format(dateObj);
  }

  /**
   * Format time
   */
  static formatTime(date: string | Date, format = 'short', locale = 'en-US'): string {
    if (!date) return '';
    
    const dateObj = new Date(date);
    if (isNaN(dateObj.getTime())) return date.toString();

    const options: Intl.DateTimeFormatOptions = {
      timeStyle: format as any,
    };

    return new Intl.DateTimeFormat(locale, options).format(dateObj);
  }

  /**
   * Format date and time
   */
  static formatDateTime(date: string | Date, dateFormat = 'short', timeFormat = 'short', locale = 'en-US'): string {
    if (!date) return '';
    
    const dateObj = new Date(date);
    if (isNaN(dateObj.getTime())) return date.toString();

    const options: Intl.DateTimeFormatOptions = {
      dateStyle: dateFormat as any,
      timeStyle: timeFormat as any,
    };

    return new Intl.DateTimeFormat(locale, options).format(dateObj);
  }

  /**
   * Get relative time (e.g., "2 hours ago")
   */
  static relativeTime(date: string | Date, locale = 'en-US'): string {
    if (!date) return '';
    
    const dateObj = new Date(date);
    if (isNaN(dateObj.getTime())) return date.toString();

    const now = new Date();
    const diffMs = now.getTime() - dateObj.getTime();
    const diffSeconds = Math.floor(diffMs / 1000);
    const diffMinutes = Math.floor(diffSeconds / 60);
    const diffHours = Math.floor(diffMinutes / 60);
    const diffDays = Math.floor(diffHours / 24);

    const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });

    if (Math.abs(diffDays) >= 1) {
      return rtf.format(-diffDays, 'day');
    } else if (Math.abs(diffHours) >= 1) {
      return rtf.format(-diffHours, 'hour');
    } else if (Math.abs(diffMinutes) >= 1) {
      return rtf.format(-diffMinutes, 'minute');
    } else {
      return rtf.format(-diffSeconds, 'second');
    }
  }

  /**
   * Format currency
   */
  static formatCurrency(amount: number, currency = 'USD', locale = 'en-US'): string {
    if (typeof amount !== 'number') return String(amount || '');

    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
    }).format(amount);
  }

  /**
   * Format number
   */
  static formatNumber(num: number, locale = 'en-US'): string {
    if (typeof num !== 'number') return String(num || '');

    return new Intl.NumberFormat(locale).format(num);
  }

  /**
   * Format percentage
   */
  static formatPercent(num: number, locale = 'en-US'): string {
    if (typeof num !== 'number') return String(num || '');

    return new Intl.NumberFormat(locale, {
      style: 'percent',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(num);
  }

  /**
   * Convert to uppercase
   */
  static uppercase(str: string): string {
    return str?.toString().toUpperCase() || '';
  }

  /**
   * Convert to lowercase
   */
  static lowercase(str: string): string {
    return str?.toString().toLowerCase() || '';
  }

  /**
   * Capitalize first letter
   */
  static capitalize(str: string): string {
    if (!str) return '';
    const s = str.toString();
    return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
  }

  /**
   * Truncate string
   */
  static truncate(str: string, length = 100, suffix = '...'): string {
    if (!str) return '';
    const s = str.toString();
    return s.length > length ? s.substring(0, length) + suffix : s;
  }

  /**
   * Pluralize word based on count
   */
  static pluralize(count: number, singular: string, plural?: string): string {
    if (count === 1) return singular;
    return plural || singular + 's';
  }

  /**
   * Conditional helper - if equals
   */
  static ifEquals(a: any, b: any, options: any): string {
    return a === b ? options.fn(this) : options.inverse(this);
  }

  /**
   * Conditional helper - if not equals
   */
  static ifNotEquals(a: any, b: any, options: any): string {
    return a !== b ? options.fn(this) : options.inverse(this);
  }

  /**
   * Conditional helper - if greater than
   */
  static ifGreater(a: number, b: number, options: any): string {
    return a > b ? options.fn(this) : options.inverse(this);
  }

  /**
   * Conditional helper - if less than
   */
  static ifLess(a: number, b: number, options: any): string {
    return a < b ? options.fn(this) : options.inverse(this);
  }

  /**
   * Each helper with index
   */
  static each(context: any[], options: any): string {
    let result = '';
    for (let i = 0; i < context.length; i++) {
      result += options.fn({ ...context[i], '@index': i, '@first': i === 0, '@last': i === context.length - 1 });
    }
    return result;
  }

  /**
   * Get array length
   */
  static getLength(array: any[]): number {
    return Array.isArray(array) ? array.length : 0;
  }

  /**
   * Join array elements
   */
  static join(array: any[], separator = ', '): string {
    return Array.isArray(array) ? array.join(separator) : '';
  }

  /**
   * URL encode string
   */
  static urlEncode(str: string): string {
    return encodeURIComponent(str || '');
  }

  /**
   * Add parameter to URL
   */
  static addParam(url: string, param: string, value: string): string {
    if (!url || !param) return url || '';
    
    const separator = url.includes('?') ? '&' : '?';
    return `${url}${separator}${encodeURIComponent(param)}=${encodeURIComponent(value)}`;
  }

  /**
   * Obfuscate email address for display
   */
  static obfuscateEmail(email: string): string {
    if (!email) return '';
    
    const [local, domain] = email.split('@');
    if (!domain) return email;
    
    const obfuscatedLocal = local.length > 2 
      ? local.charAt(0) + '*'.repeat(local.length - 2) + local.charAt(local.length - 1)
      : local;
    
    return `${obfuscatedLocal}@${domain}`;
  }

  /**
   * Generate avatar URL
   */
  static avatar(email: string, size = 80): string {
    if (!email) return '';
    
    // Simple hash function for demonstration
    let hash = 0;
    for (let i = 0; i < email.length; i++) {
      const char = email.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    
    // Use a placeholder service
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(email)}&size=${size}&background=random`;
  }

  /**
   * Generate preview text for email
   */
  static previewText(text: string, length = 100): string {
    if (!text) return '';
    
    // Strip HTML tags
    const plainText = text.replace(/<[^>]*>/g, '');
    
    // Remove extra whitespace
    const cleaned = plainText.replace(/\s+/g, ' ').trim();
    
    return this.truncate(cleaned, length, '...');
  }

  /**
   * Get current year (useful for copyright)
   */
  static currentYear(): number {
    return new Date().getFullYear();
  }

  /**
   * Generate random string (useful for cache busting)
   */
  static random(length = 8): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  /**
   * Convert newlines to HTML breaks
   */
  static nl2br(text: string): string {
    if (!text) return '';
    return text.replace(/\n/g, '<br>');
  }

  /**
   * Strip HTML tags
   */
  static stripHtml(html: string): string {
    if (!html) return '';
    return html.replace(/<[^>]*>/g, '');
  }

  /**
   * Escape HTML entities
   */
  static escapeHtml(text: string): string {
    if (!text) return '';
    
    const entityMap = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
      '/': '&#x2F;',
    };
    
    return text.replace(/[&<>"'\/]/g, (s) => entityMap[s as keyof typeof entityMap]);
  }
}
