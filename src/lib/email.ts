import nodemailer from "nodemailer";

interface SendEmailParams {
  to: string;
  subject: string;
  body: string;
}

/**
 * Sends a transactional email over SMTP using whatever mail account the
 * owner configures (Gmail, their domain host, etc.) — no third-party email
 * vendor is required. Falls back to mock logging when SMTP_HOST/SMTP_PORT/
 * SMTP_USER/SMTP_PASSWORD aren't all configured (local dev / CI, or an
 * owner who chooses not to set up email at all) — same bypass pattern
 * sendWhatsApp() uses: logs the full content and reports success.
 */
export async function sendEmail({ to, subject, body }: SendEmailParams): Promise<boolean> {
  const host = process.env.SMTP_HOST;
  const port = process.env.SMTP_PORT;
  const user = process.env.SMTP_USER;
  const password = process.env.SMTP_PASSWORD;

  if (!host || !port || !user || !password) {
    console.warn(`[SMTP Bypass] No SMTP_HOST/SMTP_PORT/SMTP_USER/SMTP_PASSWORD configured. Mock sending email:
To: ${to}
Subject: ${subject}
Body: ${body}`);
    return true;
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port: Number(port),
      secure: Number(port) === 465,
      auth: { user, pass: password },
    });

    await transporter.sendMail({
      from: process.env.SMTP_FROM || user,
      to,
      subject,
      html: body,
    });

    return true;
  } catch (error) {
    console.error(`[SMTP Email Exception] Failed to send email to ${to}:`, error);
    return false;
  }
}
