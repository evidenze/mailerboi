import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MailerboiModule } from 'mailerboi';

@Module({
  imports: [
    ConfigModule.forRoot(),
    MailerboiModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        transports: [
          // ZeptoMail API Transport
          {
            type: 'api',
            name: 'zeptomail',
            provider: 'zeptomail',
            apiKey: configService.get('ZEPTOMAIL_API_KEY'),
            credentials: {
              domain: configService.get('ZEPTOMAIL_DOMAIN'), // Optional
            },
          },
          // Mailtrap API Transport
          {
            type: 'api',
            name: 'mailtrap',
            provider: 'mailtrap',
            apiKey: configService.get('MAILTRAP_API_KEY'),
          },
          // SendGrid API Transport
          {
            type: 'api',
            name: 'sendgrid',
            provider: 'sendgrid',
            apiKey: configService.get('SENDGRID_API_KEY'),
          },
          // Mailgun API Transport
          {
            type: 'api',
            name: 'mailgun',
            provider: 'mailgun',
            apiKey: configService.get('MAILGUN_API_KEY'),
            credentials: {
              domain: configService.get('MAILGUN_DOMAIN'),
              region: configService.get('MAILGUN_REGION'), // 'us' or 'eu'
            },
          },
          // Postmark API Transport
          {
            type: 'api',
            name: 'postmark',
            provider: 'postmark',
            apiKey: configService.get('POSTMARK_API_KEY'),
          },
          // Traditional SMTP (still supported)
          {
            type: 'smtp', // Optional, defaults to 'smtp'
            name: 'smtp-gmail',
            host: 'smtp.gmail.com',
            port: 587,
            secure: false,
            auth: {
              user: configService.get('SMTP_USER'),
              pass: configService.get('SMTP_PASS'),
            },
          },
        ],
        defaults: {
          from: configService.get('FROM_EMAIL'),
        },
        template: {
          dir: './templates',
          cache: true,
        },
        globalContext: {
          appName: configService.get('APP_NAME'),
          appUrl: configService.get('APP_URL'),
        },
      }),
      inject: [ConfigService],
    }),
  ],
})
export class AppModule {}
