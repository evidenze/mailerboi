import { DynamicModule, Module, Provider } from '@nestjs/common';
import {
  MailerboiModuleOptions,
  MailerboiModuleAsyncOptions,
  MailerboiOptionsFactory,
} from '../interfaces';
import { MailerboiService } from '../services/mailerboi.service';
import { MAILERBOI_MODULE_OPTIONS } from '../constants';

/**
 * Mailerboi Module for NestJS
 */
@Module({})
export class MailerboiModule {
  /**
   * Register the module synchronously
   */
  static forRoot(options: MailerboiModuleOptions): DynamicModule {
    return {
      module: MailerboiModule,
      providers: [
        {
          provide: MAILERBOI_MODULE_OPTIONS,
          useValue: options,
        },
        {
          provide: MailerboiService,
          useFactory: (moduleOptions: MailerboiModuleOptions) => {
            return new MailerboiService(moduleOptions);
          },
          inject: [MAILERBOI_MODULE_OPTIONS],
        },
      ],
      exports: [MailerboiService],
      global: true,
    };
  }

  /**
   * Register the module asynchronously
   */
  static forRootAsync(options: MailerboiModuleAsyncOptions): DynamicModule {
    return {
      module: MailerboiModule,
      imports: options.imports || [],
      providers: [
        ...this.createAsyncProviders(options),
        {
          provide: MailerboiService,
          useFactory: (moduleOptions: MailerboiModuleOptions) => {
            return new MailerboiService(moduleOptions);
          },
          inject: [MAILERBOI_MODULE_OPTIONS],
        },
      ],
      exports: [MailerboiService],
      global: true,
    };
  }

  /**
   * Create async providers
   */
  private static createAsyncProviders(options: MailerboiModuleAsyncOptions): Provider[] {
    if (options.useExisting || options.useFactory) {
      return [this.createAsyncOptionsProvider(options)];
    }

    return [
      this.createAsyncOptionsProvider(options),
      {
        provide: options.useClass,
        useClass: options.useClass,
      },
    ];
  }

  /**
   * Create async options provider
   */
  private static createAsyncOptionsProvider(options: MailerboiModuleAsyncOptions): Provider {
    if (options.useFactory) {
      return {
        provide: MAILERBOI_MODULE_OPTIONS,
        useFactory: options.useFactory,
        inject: options.inject || [],
      };
    }

    return {
      provide: MAILERBOI_MODULE_OPTIONS,
      useFactory: async (optionsFactory: MailerboiOptionsFactory) =>
        await optionsFactory.createMailerboiOptions(),
      inject: [options.useExisting || options.useClass],
    };
  }
}
