import { HeadBucketCommand } from "@aws-sdk/client-s3";
import nodemailer from "nodemailer";
import { s3, STORAGE_BUCKET } from "./storage";
import { checkWhatsAppConnection, getWhatsAppConfig } from "./whatsapp";

export type IntegrationState = "connected" | "error" | "not_configured";

export interface IntegrationStatus {
  state: IntegrationState;
  /** Human-readable detail for the "error" state (HTTP status, exception message, etc). */
  detail?: string;
}

export interface IntegrationsStatusResult {
  whatsapp: IntegrationStatus;
  storage: IntegrationStatus;
  email: IntegrationStatus;
}

/** Not set up, or whether Meta accepts the configured number and token. */
export async function checkWhatsAppStatus(): Promise<IntegrationStatus> {
  const config = getWhatsAppConfig();
  return config ? checkWhatsAppConnection(config) : { state: "not_configured" };
}

async function checkStorageStatus(): Promise<IntegrationStatus> {
  const endpoint = process.env.S3_ENDPOINT;
  const bucket = process.env.S3_BUCKET_NAME;
  const accessKeyId = process.env.S3_ACCESS_KEY_ID;
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY;
  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) {
    return { state: "not_configured" };
  }

  try {
    await s3.send(new HeadBucketCommand({ Bucket: STORAGE_BUCKET }));
    return { state: "connected" };
  } catch (error) {
    return { state: "error", detail: error instanceof Error ? error.message : "Falha na ligação" };
  }
}

async function checkEmailStatus(): Promise<IntegrationStatus> {
  const host = process.env.SMTP_HOST;
  const port = process.env.SMTP_PORT;
  const user = process.env.SMTP_USER;
  const password = process.env.SMTP_PASSWORD;
  if (!host || !port || !user || !password) {
    return { state: "not_configured" };
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port: Number(port),
      secure: Number(port) === 465,
      auth: { user, pass: password },
    });
    await transporter.verify();
    return { state: "connected" };
  } catch (error) {
    return { state: "error", detail: error instanceof Error ? error.message : "Falha na ligação" };
  }
}

/**
 * Actively probes each optional integration (WhatsApp via Meta's Cloud API, S3/R2
 * storage, SMTP email) and reports whether it's unconfigured, reachable, or
 * configured-but-failing — as opposed to sendWhatsAppTemplate/sendEmail/storage.ts,
 * which only check "are the env vars present" before attempting a real send.
 */
export async function getIntegrationsStatus(): Promise<IntegrationsStatusResult> {
  const [whatsapp, storage, email] = await Promise.all([
    checkWhatsAppStatus(),
    checkStorageStatus(),
    checkEmailStatus(),
  ]);
  return { whatsapp, storage, email };
}
