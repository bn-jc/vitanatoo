import { NextResponse } from "next/server";
import { isPlatformInstance } from "@/lib/instance-mode";

/** A 404 for routes that exist only on the shared app (signup, login by code), null there. */
export function platformOnly(): NextResponse | null {
  return isPlatformInstance() ? null : NextResponse.json({ error: "Não encontrado." }, { status: 404 });
}

/** A 404 for the password routes, which the shared app doesn't have (it logs in by WhatsApp code). */
export function notOnPlatform(): NextResponse | null {
  return isPlatformInstance() ? NextResponse.json({ error: "Não encontrado." }, { status: 404 }) : null;
}
