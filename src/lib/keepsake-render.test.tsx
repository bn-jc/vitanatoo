import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { writeFileSync } from "node:fs";
import sharp from "sharp";
import { makeInvitation } from "@/test/fixtures";
import { toClientInvitation } from "@/lib/db-utils";
import { buildKeepsakeData } from "@/lib/keepsake";
import { renderKeepsakePdf } from "./keepsake-render";

const realFetch = globalThis.fetch;
let photoRequests: string[];

/** A w×h JPEG in one colour, for the photo server below. */
function jpeg(w: number, h: number, hue: number): Promise<Buffer> {
  return sharp({ create: { width: w, height: h, channels: 3, background: { r: 200, g: hue, b: 120 } } }).jpeg().toBuffer();
}

beforeEach(() => {
  photoRequests = [];
  // next/og fetches its own wasm with fetch too, so only intercept our photos.
  vi.stubGlobal("fetch", vi.fn(async (input: unknown, init?: RequestInit) => {
    const url = String(input);
    if (!url.startsWith("https://photos.example.com/")) return realFetch(input as string, init);
    photoRequests.push(url);
    if (url.includes("missing")) return new Response("nope", { status: 404 });
    const n = Number(url.match(/(\d+)\.jpg$/)?.[1] ?? 0);
    return new Response(new Uint8Array(await jpeg(1600 + n * 10, 1200, (n * 40) % 255)), { headers: { "Content-Type": "image/jpeg" } });
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

/** Each page's image dictionary in the PDF. */
function pageImages(pdf: Buffer): string[] {
  return pdf.toString("latin1").match(/\/Subtype \/Image [^>]*>>/g) ?? [];
}

describe("renderKeepsakePdf", () => {
  it("draws every page as an A4 JPEG in one PDF, photos and messages included", async () => {
    const inv = toClientInvitation(makeInvitation({
      splashImage: "https://photos.example.com/cover-1.jpg",
      eventDate: new Date("2027-05-15T15:00:00Z"),
      location: "Quinta das Flores, Maputo",
      verseText: "O amor tudo sofre, tudo crê, tudo espera, tudo suporta.",
      verseRef: "1 Cor 13:7",
      brideFather: "Carlos Mondlane", brideMother: "Luísa Mondlane (em memória)",
      groomFather: "João Silva", groomMother: "Marta Silva",
      programItems: JSON.stringify([
        { id: "1", time: "10:00", title: "Cerimónia Religiosa", location: "Igreja de Santo António", directions: "ao lado da escola primária" },
        { id: "2", time: "13:00", title: "Sessão de fotos", location: "Jardim Tunduru" },
        { id: "3", time: "17:00", title: "Recepção", location: "Quinta das Flores" },
      ]),
      programNote: "Haverá transporte da igreja para a quinta.",
      dressCode: "Smart Casual",
      storyTitle: "A nossa história",
      storyContent: "Conhecemo-nos na **faculdade**, numa tarde de chuva.\n\n" + "Depois disso, cada dia foi uma nova aventura. ".repeat(40),
      storyImage: "https://photos.example.com/story-2.jpg",
      galleryImages: JSON.stringify([
        { url: "https://photos.example.com/g-3.jpg", caption: "O pedido" },
        { url: "https://photos.example.com/g-4.jpg" },
        { url: "https://photos.example.com/missing-5.jpg" },
        { url: "https://photos.example.com/g-6.jpg", caption: "Em Bilene" },
        { url: "https://photos.example.com/g-7.jpg" },
      ]),
      coupleNote: "Obrigado por fazerem parte deste dia.",
      closingImage: "https://photos.example.com/closing-8.jpg",
      closingText: "Com todo o nosso carinho,",
      closingSignature: "Ana & Bruno",
    }));
    const messages = Array.from({ length: 14 }, (_, i) => ({
      author: `Convidado ${i + 1}`,
      content: i % 3 === 0 ? "Muitas felicidades aos noivos! 💍🥂 Que sejam muito felizes." : "Parabéns! ".repeat(20 + i * 4),
      createdAt: new Date(Date.UTC(2027, 4, 1 + i)),
    }));

    const data = buildKeepsakeData(inv, messages);
    const pdf = await renderKeepsakePdf(data);

    expect(pdf.subarray(0, 8).toString("latin1")).toBe("%PDF-1.4");
    const images = pageImages(pdf);
    expect(images).toHaveLength(data.pages.length);
    for (const dict of images) {
      expect(dict).toContain("/Width 1240 /Height 1754");
      expect(dict).toContain("/DCTDecode");
    }
    expect(pdf.toString("latin1")).toContain(`/Count ${data.pages.length}`);
    // Every photo was fetched once, the missing one too (its tile draws empty).
    expect(new Set(photoRequests).size).toBe(8);
    if (process.env.KEEPSAKE_OUT) writeFileSync(process.env.KEEPSAKE_OUT, pdf);
  }, 120_000);

  it("draws a bare invitation, with no photos, as its opening page alone", async () => {
    const inv = toClientInvitation(makeInvitation({ showProgram: false, showStory: false }));
    const data = buildKeepsakeData(inv, []);
    expect(data.pages).toEqual([{ kind: "cover" }]);
    const pdf = await renderKeepsakePdf(data);
    expect(pageImages(pdf)).toHaveLength(1);
    expect(photoRequests).toEqual([]);
  }, 60_000);
});
