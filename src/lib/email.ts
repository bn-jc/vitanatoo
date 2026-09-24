import nodemailer from "nodemailer";
import { prisma } from "./db";
import { VITANA_URL } from "@/lib/site-url";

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

/**
 * Fetches the admin/accounting notification emails from database configuration
 * and sends an email alert to the configured addresses.
 */
export async function notifyAdmins(
  subject: string,
  htmlContent: string,
  target: "ALL" | "ADMIN_ONLY" = "ADMIN_ONLY"
) {
  try {
    // 1. Get the admin emails from database or env variable
    const adminConfig = await prisma.platformConfig.findUnique({
      where: { key: "admin_notify_emails" }
    });
    const adminEmailsString = adminConfig?.value || process.env.ADMIN_NOTIFY_EMAILS || "";
    let emailsList = adminEmailsString
      .split(",")
      .map((e: string) => e.trim())
      .filter((e: string) => e.length > 0 && e.includes("@"));

    // 2. If target is ALL (e.g. for payments), load accountant emails too
    if (target === "ALL") {
      const accountingConfig = await prisma.platformConfig.findUnique({
        where: { key: "accounting_notify_emails" }
      });
      const accountingEmailsString = accountingConfig?.value || process.env.ACCOUNTING_NOTIFY_EMAILS || "";
      const accountingList = accountingEmailsString
        .split(",")
        .map((e: string) => e.trim())
        .filter((e: string) => e.length > 0 && e.includes("@"));
      
      // Merge and deduplicate
      emailsList = Array.from(new Set([...emailsList, ...accountingList]));
    }

    if (emailsList.length === 0) {
      console.info(`[notifyAdmins] No notification emails configured for target ${target}. Skipping alert.`);
      return;
    }

    // 3. Wrap HTML content in a beautiful, premium HTML template
    const fullHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
              background-color: #f3f4f6;
              color: #1f2937;
              margin: 0;
              padding: 0;
              -webkit-font-smoothing: antialiased;
            }
            .wrapper {
              width: 100%;
              padding: 2rem 0;
              background-color: #f3f4f6;
            }
            .container {
              max-width: 600px;
              margin: 0 auto;
              background-color: #ffffff;
              border-radius: 16px;
              overflow: hidden;
              box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05), 0 8px 10px -6px rgba(0, 0, 0, 0.05);
              border: 1px solid #e5e7eb;
            }
            .header {
              background: linear-gradient(135deg, #e11d48, #be123c);
              padding: 2.5rem 2rem;
              text-align: center;
              color: #ffffff;
            }
            .header h1 {
              margin: 0;
              font-size: 1.5rem;
              font-weight: 800;
              letter-spacing: -0.025em;
            }
            .header p {
              margin: 0.5rem 0 0 0;
              font-size: 0.875rem;
              opacity: 0.9;
            }
            .content {
              padding: 2.5rem 2rem;
              line-height: 1.6;
            }
            .footer {
              background-color: #f9fafb;
              padding: 1.5rem 2rem;
              text-align: center;
              font-size: 0.75rem;
              color: #6b7280;
              border-top: 1px solid #f3f4f6;
            }
            .footer a {
              color: #e11d48;
              text-decoration: none;
              font-weight: 600;
            }
            .btn {
              display: inline-block;
              background-color: #e11d48;
              color: #ffffff !important;
              padding: 0.75rem 1.5rem;
              border-radius: 9999px;
              text-decoration: none;
              font-weight: 700;
              font-size: 0.875rem;
              margin-top: 1.5rem;
              box-shadow: 0 4px 6px -1px rgba(225, 29, 72, 0.2);
            }
            .badge {
              display: inline-block;
              padding: 0.25rem 0.75rem;
              border-radius: 9999px;
              font-size: 0.75rem;
              font-weight: 700;
              text-transform: uppercase;
              letter-spacing: 0.05em;
            }
            .badge-primary {
              background-color: #ffe4e6;
              color: #be123c;
            }
          </style>
        </head>
        <body>
          <div class="wrapper">
            <div class="container">
              <div class="header">
                <h1>Vitana Alerta</h1>
                <p>Notificação Automática do Sistema</p>
              </div>
              <div class="content">
                ${htmlContent}
              </div>
              <div class="footer">
                Este é um email automático enviado pela plataforma <a href="${VITANA_URL}">Vitana RSVP</a>.<br>
                © ${new Date().getFullYear()} Vitana. Todos os direitos reservados.
              </div>
            </div>
          </div>
        </body>
      </html>
    `;

    // 3. Dispatch emails in parallel
    await Promise.all(
      emailsList.map((email: string) => sendEmail({ to: email, subject, body: fullHtml }))
    );
  } catch (error) {
    console.error("[notifyAdmins] Failed to send email alert to administrators:", error);
  }
}
