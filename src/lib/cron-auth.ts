import { createHash, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";

/**
 * Checks the `Authorization: Bearer $CRON_SECRET` header the /api/cron/*
 * routes and GET /api/health/whatsapp are called with. Returns the error
 * response to send back, or null when the request may proceed.
 *
 * Compares SHA-256 digests with timingSafeEqual, so the time taken says
 * nothing about how much of the secret a guess got right (and the lengths
 * always match, which timingSafeEqual requires).
 */
export function requireCronSecret(req: Request): NextResponse | null {
  return requireBearerSecret(req, "CRON_SECRET");
}

/** The same check against another secret, e.g. ADMIN_SECRET for /api/admin/*. */
export function requireBearerSecret(req: Request, envName: string): NextResponse | null {
  const secret = process.env[envName];
  if (!secret) {
    return NextResponse.json({ error: `${envName} não está configurado.` }, { status: 500 });
  }
  const digest = (value: string) => createHash("sha256").update(value).digest();
  const provided = req.headers.get("authorization") ?? "";
  if (!timingSafeEqual(digest(provided), digest(`Bearer ${secret}`))) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }
  return null;
}
