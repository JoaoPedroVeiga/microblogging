import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { ConfigService } from '@nestjs/config';

export interface EmailOptions {
  from: string;
  to: string;
  subject: string;
  html: string;
}

@Injectable()
export class EmailUtil {
  private transporter: nodemailer.Transporter;
  private readonly logger = new Logger(EmailUtil.name);

  constructor(private configService: ConfigService) {
    this.transporter = nodemailer.createTransport({
      host: this.configService.get<string>('SMTP_HOST'),
      port: parseInt(this.configService.get<string>('SMTP_PORT') || '587'),
      secure: this.configService.get<string>('SMTP_SECURE') === 'true',
      auth: {
        user: this.configService.get<string>('SMTP_USER'),
        pass: this.configService.get<string>('SMTP_PASS'),
      },
    });
  }

  async sendPasswordResetEmail(email: string, token: string): Promise<void> {
    const resetUrl = `${this.configService.get<string>('FRONTEND_URL')}/reset-password?token=${token}`;

    const mailOptions: EmailOptions = {
      from:
        this.configService.get<string>('SMTP_FROM') || 'noreply@blogsocial.com',
      to: email,
      subject: 'Redefinição de Senha - Blog Social',
      html: `
        <h1>Redefinição de Senha</h1>
        <p>Você solicitou a redefinição de sua senha. Clique no link abaixo para criar uma nova senha:</p>
        <a href="${resetUrl}" style="background-color: #4CAF50; color: white; padding: 14px 20px; text-decoration: none; border-radius: 4px; display: inline-block;">
          Redefinir Senha
        </a>
        <p>Este link expira em 1 hora.</p>
        <p>Se você não solicitou esta redefinição, ignore este email.</p>
        <hr>
        <p style="color: #666; font-size: 12px;">
          Este é um email automático, por favor não responda.
        </p>
      `,
    };

    try {
      await this.transporter.sendMail(mailOptions);
      this.logger.log(`Email de recuperação enviado para: ${email}`);
    } catch (error) {
      this.logger.error(`Erro ao enviar email para ${email}:`, error);
      throw new Error('Falha ao enviar email de recuperação');
    }
  }

  async sendEmail(options: EmailOptions): Promise<void> {
    try {
      await this.transporter.sendMail(options);
      this.logger.log(`Email enviado para: ${options.to}`);
    } catch (error) {
      this.logger.error(`Erro ao enviar email para ${options.to}:`, error);
      throw error;
    }
  }
}
