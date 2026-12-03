import nodemailer, { type Transporter } from "nodemailer";
import { env } from "../config/env";

export interface MailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
  attachments?: Array<{ filename: string; path: string; contentType?: string }>;
}

export const isMailConfigured = () => Boolean(env.mail.host && env.mail.from);

let transporter: Transporter | null = null;

function getTransporter(): Transporter {
  transporter ??= nodemailer.createTransport({
    host: env.mail.host,
    port: env.mail.port,
    secure: env.mail.secure,
    auth: env.mail.user ? { user: env.mail.user, pass: env.mail.pass } : undefined,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
  return transporter;
}

/**
 * Sends one email. Throws on failure; callers decide whether that is fatal.
 * Without SMTP settings, development logs the message (like the SMS service)
 * and production throws so the failure is recorded and can be retried.
 */
export async function sendMail(message: MailMessage): Promise<void> {
  if (!isMailConfigured()) {
    if (env.isDevelopment) {
      console.log("--------------------------------");
      console.log("Development email (SMTP not configured)");
      console.log("To:", message.to);
      console.log("Subject:", message.subject);
      console.log("Attachments:", message.attachments?.map((a) => a.filename).join(", ") || "none");
      console.log("--------------------------------");
      return;
    }
    throw new Error("Email is not configured (SMTP_HOST / MAIL_FROM)");
  }

  await getTransporter().sendMail({ from: env.mail.from, ...message });
}
