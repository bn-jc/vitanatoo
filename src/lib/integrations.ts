import { HeadBucketCommand } from "@aws-sdk/client-s3";
import nodemailer from "nodemailer";
import { s3, STORAGE_BUCKET } from "./storage";
import { checkMetaStatus, getMetaConfig } from "./whatsapp-meta";

export type IntegrationState = "connected" | "error" | "not_configured";

export interface IntegrationStatus {
  state: IntegrationState;
  /** Human-readable detail for the "error" state (HTTP status, exception message, etc). */
  detail?: string;
  /** WhatsApp only: "meta" when the official Cloud API sends (approved templates); absent for Evolution API. */
  provider?: "meta";
}

export interface IntegrationsStatusResult {
  whatsapp: IntegrationStatus;
  storage: IntegrationStatus;
  email: IntegrationStatus;
}

export async function checkWhatsAppStatus(): Promise<IntegrationStatus> {
  const meta = getMetaConfig();
  if (meta) return { ...(await checkMetaStatus(meta)), provider: "meta" };
  return checkEvolutionStatus();
}

async function checkEvolutionStatus(): Promise<IntegrationStatus> {
  const apiUrl = process.env.EVOLUTION_API_URL;
  const apiKey = process.env.EVOLUTION_API_KEY;
  const instance = process.env.EVOLUTION_INSTANCE_NAME;
  if (!apiUrl || !apiKey || !instance) {
    return { state: "not_configured" };
  }

  const baseUrl = apiUrl.endsWith("/") ? apiUrl.slice(0, -1) : apiUrl;
  try {
    const response = await fetch(`${baseUrl}/instance/connectionState/${instance}`, {
      headers: { apikey: apiKey },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) {
      return { state: "error", detail: `HTTP ${response.status}` };
    }
    const body = await response.json().catch(() => ({}));
    const connectionState = body?.instance?.state ?? body?.state;
    if (connectionState === "open") {
      return { state: "connected" };
    }
    return { state: "error", detail: connectionState ? `Estado: ${connectionState}` : "Instância não conectada" };
  } catch (error) {
    return { state: "error", detail: error instanceof Error ? error.message : "Falha na ligação" };
  }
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
 * Actively probes each optional integration (WhatsApp via Meta or Evolution API, S3/R2
 * storage, SMTP email) and reports whether it's unconfigured, reachable, or
 * configured-but-failing — as opposed to sendWhatsApp/sendEmail/storage.ts,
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
