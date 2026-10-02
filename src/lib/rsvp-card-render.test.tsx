import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { deflateSync } from "node:zlib";
import { makeInvitation } from "@/test/fixtures";
import { toClientInvitation } from "@/lib/db-utils";
import { buildRsvpCardData, type RsvpCardData } from "@/lib/rsvp-card";
import { CARD_SIZE, loadCardPhoto, renderRsvpCard } from "./rsvp-card-render";

/** A solid-colour w×h PNG, built by hand so the test needs no image library. */
function makePng(w: number, h: number): Buffer {
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (buf: Buffer) => {
    let c = 0xffffffff;
    for (const byte of buf) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type), data]);
    const sum = Buffer.alloc(4);
    sum.writeUInt32BE(crc(body));
    return Buffer.concat([len, body, sum]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(w * 3, 0x80)]);
  const raw = Buffer.concat(Array.from({ length: h }, () => row));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function pngSize(png: Buffer) {
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
}

const PHOTO = makePng(40, 50);
const realFetch = globalThis.fetch;
let photoRequests: string[];

function stubPhotoServer(respond: (url: string) => Response) {
  // next/og fetches its own wasm with fetch too, so only intercept our photos.
  vi.stubGlobal("fetch", vi.fn(async (input: unknown, init?: RequestInit) => {
    const url = String(input);
    if (!url.startsWith("https://photos.example.com/")) return realFetch(input as string, init);
    photoRequests.push(url);
    return respond(url);
  }));
}

function cardData(overrides: Record<string, unknown>, style: "framed" | "photo" = "framed"): RsvpCardData {
  const inv = toClientInvitation(makeInvitation({
    groomName: "Benjamim Chambule",
    brideName: "Luísa Simbine",
    groomFather: "Jorge Chambule",
    brideMother: "Luísa Maposse (em memória)",
    eventDate: new Date("2026-11-28T00:00:00Z"),
    showProgram: true,
    programItems: JSON.stringify([
      { id: "1", time: "9:00", title: "Cerimónia Religiosa", location: "Igreja do Nazareno de Bagamoio" },
      { id: "2", time: "13:00", title: "Cerimónia Civil", location: "Salões de evento Eyzen" },
    ]),
    ...overrides,
  } as never));
  return buildRsvpCardData(inv, { name: "Augusto Condela e esposa", count: 2 }, style);
}

beforeEach(() => {
  photoRequests = [];
  stubPhotoServer(() => new Response(new Uint8Array(PHOTO)));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("renderRsvpCard", () => {
  it("renders a 1080×1350 PNG without a photo", async () => {
    const png = await renderRsvpCard(cardData({ splashImage: null }));
    expect(png.subarray(1, 4).toString()).toBe("PNG");
    expect(pngSize(png)).toEqual(CARD_SIZE);
    expect(photoRequests).toEqual([]);
  }, 30000);

  it("renders the couple photo in every photo shape and both card styles", async () => {
    for (const photoShape of ["arch", "circle", "heart", "diamond", "polaroid", "squircle", "square", "original"]) {
      for (const borderStyle of ["none", "thin", "ornate"]) {
        const png = await renderRsvpCard(cardData({ splashImage: "https://photos.example.com/couple.png", photoShape, borderStyle }));
        expect(pngSize(png)).toEqual(CARD_SIZE);
      }
    }
    const fullPhoto = await renderRsvpCard(cardData({ splashImage: "https://photos.example.com/couple.png" }, "photo"));
    expect(pngSize(fullPhoto)).toEqual(CARD_SIZE);
    // One download, shared by every card.
    expect(photoRequests).toEqual(["https://photos.example.com/couple.png"]);
  }, 60000);

  it("still renders (without the photo) when the photo can't be downloaded", async () => {
    stubPhotoServer(() => new Response("nope", { status: 404 }));
    const png = await renderRsvpCard(cardData({ splashImage: "https://photos.example.com/missing.png" }, "photo"));
    expect(pngSize(png)).toEqual(CARD_SIZE);
  }, 30000);
});

describe("loadCardPhoto", () => {
  it("returns a data URI for a JPEG or PNG", async () => {
    stubPhotoServer(() => new Response(new Uint8Array(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0]))));
    expect(await loadCardPhoto("https://photos.example.com/a.jpg")).toMatch(/^data:image\/jpeg;base64,/);
  });

  it("rejects formats next/og can't draw, and doesn't cache the failure", async () => {
    stubPhotoServer(() => new Response("RIFF....WEBP"));
    expect(await loadCardPhoto("https://photos.example.com/b.webp")).toBeNull();
    expect(await loadCardPhoto("https://photos.example.com/b.webp")).toBeNull();
    expect(photoRequests).toHaveLength(2);
  });

  it("refuses a photo whose Content-Length is over 12 MB without reading it", async () => {
    let pulled = false;
    const body = new ReadableStream({ pull() { pulled = true; } }, { highWaterMark: 0 });
    stubPhotoServer(() => new Response(body, { headers: { "content-length": String(13 * 1024 * 1024) } }));
    expect(await loadCardPhoto("https://photos.example.com/huge-declared.jpg")).toBeNull();
    expect(pulled).toBe(false);
  });

  it("stops downloading once a photo without a Content-Length passes 12 MB", async () => {
    const chunk = new Uint8Array(1024 * 1024);
    chunk[0] = 0xff; chunk[1] = 0xd8;
    let sent = 0;
    const body = new ReadableStream<Uint8Array>({
      pull(controller) { sent += 1; controller.enqueue(chunk); },
    });
    stubPhotoServer(() => new Response(body));
    expect(await loadCardPhoto("https://photos.example.com/huge-streamed.jpg")).toBeNull();
    expect(sent).toBeLessThan(20);
  });

  it("only fetches http(s) URLs", async () => {
    stubPhotoServer(() => new Response(new Uint8Array([0xff, 0xd8])));
    expect(await loadCardPhoto("file:///etc/passwd")).toBeNull();
    expect(photoRequests).toHaveLength(0);
  });
});
