import chalk from 'chalk';
import { TEMPLATE_TYPES } from '../../constants';

export interface ListOptions {
  verbose: boolean;
}

export class ListCommand {
  async execute(options: ListOptions): Promise<void> {
    console.log(chalk.blue('\n📧 Available Email Template Types\n'));

    const templateInfo = {
      'welcome': {
        description: 'Welcome email with email verification',
        category: 'transactional',
        variables: ['name', 'email', 'verificationUrl', 'appName'],
      },
      'password-reset': {
        description: 'Password reset request email',
        category: 'transactional',
        variables: ['name', 'resetUrl', 'expirationTime', 'appName'],
      },
      'order-confirmation': {
        description: 'E-commerce order confirmation',
        category: 'transactional',
        variables: ['orderNumber', 'items', 'total', 'shippingAddress'],
      },
      'newsletter': {
        description: 'Marketing newsletter template',
        category: 'marketing',
        variables: ['content', 'unsubscribeUrl', 'preferencesUrl'],
      },
      'notification': {
        description: 'Generic notification email',
        category: 'system',
        variables: ['title', 'message', 'actionUrl', 'actionText'],
      },
      'two-factor': {
        description: 'Two-factor authentication code',
        category: 'transactional',
        variables: ['code', 'expirationTime', 'appName'],
      },
      'account-deletion': {
        description: 'Account deletion confirmation',
        category: 'transactional',
        variables: ['name', 'confirmationUrl', 'appName'],
      },
      'invoice': {
        description: 'Invoice/receipt email',
        category: 'transactional',
        variables: ['invoiceNumber', 'items', 'total', 'dueDate'],
      },
    };

    for (const type of TEMPLATE_TYPES) {
      const info = templateInfo[type];
      const categoryColor = this.getCategoryColor(info.category);
      
      console.log(`${chalk.green('●')} ${chalk.bold(type)}`);
      
      if (options.verbose) {
        console.log(`  ${chalk.gray('Description:')} ${info.description}`);
        console.log(`  ${chalk.gray('Category:')} ${categoryColor(info.category)}`);
        console.log(`  ${chalk.gray('Variables:')} ${info.variables.join(', ')}`);
        console.log('');
      }
    }

    if (!options.verbose) {
      console.log(chalk.yellow('\nUse --verbose for detailed information about each template type.'));
    }

    console.log(chalk.blue('\n📝 Usage Examples:\n'));
    console.log('  Generate welcome template:');
    console.log(chalk.gray('    mailerboi generate welcome'));
    console.log('');
    console.log('  Generate custom password reset:');
    console.log(chalk.gray('    mailerboi generate password-reset --name custom-reset'));
    console.log('');
    console.log('  Initialize templates directory:');
    console.log(chalk.gray('    mailerboi init'));
    console.log('');
  }

  private getCategoryColor(category: string): (text: string) => string {
    switch (category) {
      case 'transactional':
        return chalk.cyan;
      case 'marketing':
        return chalk.magenta;
      case 'system':
        return chalk.yellow;
      default:
        return chalk.white;
    }
  }
}
