#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import { InitCommand } from './commands/init.command';
import { GenerateCommand } from './commands/generate.command';
import { ListCommand } from './commands/list.command';

const program = new Command();

program
  .name('mailerboi')
  .description('CLI tool for Mailerboi email templates')
  .version('1.0.0');

// Add aliases for backward compatibility
program
  .alias('nest-email');

// Init command
program
  .command('init')
  .description('Initialize templates directory with README and examples')
  .option('-d, --dir <directory>', 'Templates directory', 'templates')
  .option('-f, --force', 'Force overwrite existing files', false)
  .action(async (options) => {
    try {
      const initCommand = new InitCommand();
      await initCommand.execute(options);
    } catch (error) {
      console.error(chalk.red(`Error: ${error.message}`));
      process.exit(1);
    }
  });

// Generate command
program
  .command('generate <type>')
  .alias('g')
  .description('Generate a specific template type')
  .option('-n, --name <name>', 'Template name (default: type name)')
  .option('-d, --dir <directory>', 'Output directory', 'templates')
  .option('-f, --force', 'Force overwrite existing files', false)
  .option('--no-text', 'Skip text version generation')
  .option('--no-styles', 'Skip inline styles')
  .action(async (type, options) => {
    try {
      const generateCommand = new GenerateCommand();
      await generateCommand.execute(type, options);
    } catch (error) {
      console.error(chalk.red(`Error: ${error.message}`));
      process.exit(1);
    }
  });

// List command
program
  .command('list')
  .alias('ls')
  .description('Show all available template types')
  .option('-v, --verbose', 'Show detailed information', false)
  .action(async (options) => {
    try {
      const listCommand = new ListCommand();
      await listCommand.execute(options);
    } catch (error) {
      console.error(chalk.red(`Error: ${error.message}`));
      process.exit(1);
    }
  });

// Error handling
program.on('command:*', () => {
  console.error(chalk.red(`Invalid command: ${program.args.join(' ')}`));
  console.log('See --help for a list of available commands.');
  process.exit(1);
});

// Parse arguments
if (process.argv.length === 2) {
  program.help();
}

program.parse(process.argv);
