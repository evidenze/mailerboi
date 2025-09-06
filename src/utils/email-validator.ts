import * as validator from 'validator';
import { EmailValidationResult } from '../interfaces';

/**
 * Email validation utility class
 */
export class EmailValidator {
  /**
   * Validate a single email address
   */
  static validate(email: string): EmailValidationResult {
    const result: EmailValidationResult = {
      valid: false,
      email: email.trim().toLowerCase(),
      errors: [],
      warnings: [],
    };

    // Check if email is empty
    if (!result.email) {
      result.errors.push('Email address is required');
      return result;
    }

    // Basic format validation
    if (!validator.isEmail(result.email)) {
      result.errors.push('Invalid email format');
      return result;
    }

    // Extract domain
    const domain = result.email.split('@')[1];
    result.domain = domain;

    // Check for common typos in popular domains
    const domainSuggestions = this.getDomainSuggestions(domain);
    if (domainSuggestions.length > 0) {
      result.warnings.push(`Did you mean: ${domainSuggestions.join(', ')}?`);
    }

    // Check for disposable email domains
    if (this.isDisposableEmail(domain)) {
      result.warnings.push('This appears to be a disposable email address');
    }

    // Check for role-based email addresses
    if (this.isRoleBasedEmail(result.email)) {
      result.warnings.push('This appears to be a role-based email address');
    }

    result.valid = result.errors.length === 0;
    return result;
  }

  /**
   * Validate multiple email addresses
   */
  static validateBatch(emails: string[]): EmailValidationResult[] {
    return emails.map(email => this.validate(email));
  }

  /**
   * Check if email domain is likely a typo of popular domains
   */
  private static getDomainSuggestions(domain: string): string[] {
    const popularDomains = [
      'gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'aol.com',
      'icloud.com', 'protonmail.com', 'zoho.com', 'yandex.com'
    ];

    const suggestions: string[] = [];
    
    for (const popularDomain of popularDomains) {
      const similarity = this.calculateSimilarity(domain, popularDomain);
      if (similarity > 0.7 && similarity < 1.0) {
        suggestions.push(popularDomain);
      }
    }

    return suggestions;
  }

  /**
   * Check if domain is a known disposable email provider
   */
  private static isDisposableEmail(domain: string): boolean {
    const disposableDomains = [
      '10minutemail.com', '10minutemail.co.uk', 'temp-mail.org',
      'guerrillamail.com', 'mailinator.com', 'throwaway.email',
      'getnada.com', 'tempmail.dev', '20minutemail.it'
    ];

    return disposableDomains.includes(domain.toLowerCase());
  }

  /**
   * Check if email is role-based (admin, support, etc.)
   */
  private static isRoleBasedEmail(email: string): boolean {
    const roleBasedPrefixes = [
      'admin', 'administrator', 'support', 'help', 'info', 'contact',
      'sales', 'marketing', 'noreply', 'no-reply', 'postmaster', 'webmaster',
      'hostmaster', 'listserv', 'abuse', 'security', 'root', 'daemon'
    ];

    const localPart = email.split('@')[0].toLowerCase();
    return roleBasedPrefixes.includes(localPart);
  }

  /**
   * Calculate string similarity using Levenshtein distance
   */
  private static calculateSimilarity(str1: string, str2: string): number {
    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;
    
    if (longer.length === 0) return 1.0;
    
    const distance = this.levenshteinDistance(longer, shorter);
    return (longer.length - distance) / longer.length;
  }

  /**
   * Calculate Levenshtein distance between two strings
   */
  private static levenshteinDistance(str1: string, str2: string): number {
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
   * Extract all email addresses from a text string
   */
  static extractEmails(text: string): string[] {
    const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g;
    const matches = text.match(emailRegex);
    return matches ? [...new Set(matches)] : [];
  }

  /**
   * Normalize email address (lowercase, trim)
   */
  static normalize(email: string): string {
    return email.trim().toLowerCase();
  }

  /**
   * Check if email domain has MX record (requires DNS lookup)
   * Note: This is a placeholder - real implementation would need DNS resolution
   */
  static async hasMXRecord(domain: string): Promise<boolean> {
    // In a real implementation, you would use a DNS library like 'dns' module
    // For now, return true for common domains
    const commonDomains = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com'];
    return commonDomains.includes(domain.toLowerCase());
  }
}
