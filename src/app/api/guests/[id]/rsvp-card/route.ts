import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { toClientInvitation } from "@/lib/db-utils";
import { buildRsvpCardData, resolveRsvpCardStyle } from "@/lib/rsvp-card";
import { renderRsvpCard } from "@/lib/rsvp-card-render";
import { pngToPdf } from "@/lib/png-to-pdf";
import { checkRateLimit } from "@/lib/rate-limit";
import { logError } from "@/lib/logger";

/** Card downloads per IP per minute for guests (the owner isn't limited).
 * Each one draws the card, which takes a moment of CPU. */
const PUBLIC_DOWNLOADS_PER_MINUTE = 10;

/**
 * GET /api/guests/[id]/rsvp-card?format=png|pdf — the guest's personalised
 * confirmation card (the same image their WhatsApp confirmation carries), to
 * save or print: `png` (the default) is the photo, `pdf` an A4 page with the
 * card centred. `inline=1` shows it in the browser instead of downloading
 * it (the card preview next to the download buttons links there).
 *
 * The guest themselves (anyone with the guest's id, the same access as the
 * public RSVP PUT) gets it only once they've confirmed — the card says
 * "Presença confirmada" — and not when the couple turned the card off
 * ("none"). The owner can print any guest's card, whatever their answer
 * (e.g. someone who confirmed by phone), as the framed card if it's off.
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const query = new URL(req.url).searchParams;
  const format = query.get("format") === "pdf" ? "pdf" : "png";
  const disposition = query.get("inline") === "1" ? "inline" : "attachment";

  try {
    const guest = await prisma.guest.findUnique({ where: { id }, include: { invitation: true } });
    if (!guest) return NextResponse.json({ error: "Guest not found" }, { status: 404 });

    const session = await getSession();
    const isOwner = !!session && guest.invitation.userId === session.user.id;
    const savedStyle = resolveRsvpCardStyle(guest.invitation.rsvpCardStyle);

    if (!isOwner) {
      if (savedStyle === "none") return NextResponse.json({ error: "Card not available" }, { status: 404 });
      const ip =
        req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
        req.headers.get("x-real-ip") ||
        "unknown";
      if (!checkRateLimit(ip, "rsvp-card-download", PUBLIC_DOWNLOADS_PER_MINUTE, 60 * 1000)) {
        return NextResponse.json(
          { error: "Demasiadas tentativas. Aguarde um momento antes de tentar novamente." },
          { status: 429 }
        );
      }
    }

    if (!isOwner && guest.status !== "CONFIRMED") {
      return NextResponse.json({ error: "O cartão só fica disponível depois de confirmar a presença." }, { status: 409 });
    }

    const style = savedStyle === "none" ? "framed" : savedStyle;
    const png = await renderRsvpCard(
      buildRsvpCardData(toClientInvitation(guest.invitation), { name: guest.name, count: guest.count }, style)
    );
    const body = format === "pdf" ? pngToPdf(png, `Convite — ${guest.name}`) : png;
    const fileName = `convite-${guest.slug || "confirmado"}.${format}`;

    return new Response(new Uint8Array(body), {
      headers: {
        "Content-Type": format === "pdf" ? "application/pdf" : "image/png",
        "Content-Disposition": `${disposition}; filename="${fileName.replace(/[^\w.-]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    logError("RSVP Card Download", error);
    return NextResponse.json({ error: "Error rendering the card" }, { status: 500 });
  }
}
