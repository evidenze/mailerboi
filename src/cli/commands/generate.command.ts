import * as fs from 'fs-extra';
import * as path from 'path';
import chalk from 'chalk';
import { TEMPLATE_TYPES } from '../../constants';
import { TemplateGenerator } from '../generators/template.generator';

export interface GenerateOptions {
  name?: string;
  dir: string;
  force: boolean;
  text: boolean;
  styles: boolean;
}

export class GenerateCommand {
  private readonly templateGenerator = new TemplateGenerator();

  async execute(type: string, options: GenerateOptions): Promise<void> {
    // Validate template type
    if (!TEMPLATE_TYPES.includes(type as any)) {
      throw new Error(`Invalid template type: ${type}. Available types: ${TEMPLATE_TYPES.join(', ')}`);
    }

    const templateName = options.name || type;
    const outputDir = path.resolve(process.cwd(), options.dir);
    
    console.log(chalk.blue(`Generating ${type} template: ${templateName}`));

    // Ensure output directory exists
    await fs.ensureDir(outputDir);

    // Generate HTML template
    const htmlPath = path.join(outputDir, `${templateName}.hbs`);
    if (await fs.pathExists(htmlPath) && !options.force) {
      throw new Error(`Template ${templateName}.hbs already exists. Use --force to overwrite.`);
    }

    const htmlContent = await this.templateGenerator.generateHtml(type, {
      includeStyles: options.styles,
    });
    
    await fs.writeFile(htmlPath, htmlContent, 'utf8');
    console.log(chalk.green(`✅ Created ${templateName}.hbs`));

    // Generate text version if requested
    if (options.text) {
      const textPath = path.join(outputDir, `${templateName}.txt`);
      if (await fs.pathExists(textPath) && !options.force) {
        console.log(chalk.yellow(`⚠️  Text template ${templateName}.txt already exists, skipping...`));
      } else {
        const textContent = await this.templateGenerator.generateText(type);
        await fs.writeFile(textPath, textContent, 'utf8');
        console.log(chalk.green(`✅ Created ${templateName}.txt`));
      }
    }

    console.log(chalk.green('\n✅ Template generated successfully!'));
    console.log(chalk.yellow('\nNext steps:'));
    console.log(`  1. Customize the template at: ${htmlPath}`);
    console.log(`  2. Test the template in your application`);
    console.log(`  3. Use in your code: template: '${templateName}'`);
  }
}
