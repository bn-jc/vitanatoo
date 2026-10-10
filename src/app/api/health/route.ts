import { NextResponse } from "next/server";

/** Liveness for Docker/Coolify, plus which build is running: the commit the
 * image was built from (APP_VERSION, set in the Dockerfile), so a redeploy can
 * be checked with one request. "dev" when not running from an image. */
export async function GET() {
  return NextResponse.json({
    status: "healthy",
    version: process.env.APP_VERSION?.slice(0, 7) || "dev",
    timestamp: new Date().toISOString(),
  });
}
