import { describe, it, expect } from "vitest";
import { deflateSync, inflateSync } from "node:zlib";
import { decodePng, jpegPagesToPdf, pngToPdf } from "./png-to-pdf";

/** CRCs aren't checked by the decoder, so chunks carry a dummy one. */
function chunk(type: string, data: Buffer): Buffer {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  return Buffer.concat([length, Buffer.from(type, "latin1"), data, Buffer.alloc(4)]);
}

/** Encodes pixels as a PNG, filtering row y with filters[y % filters.length]. */
function encodePng(width: number, height: number, channels: 3 | 4, pixels: number[], filters: number[]): Buffer {
  const stride = width * channels;
  const rows: number[] = [];
  const px = (y: number, x: number) => (y < 0 || x < 0 ? 0 : pixels[y * stride + x]);
  for (let y = 0; y < height; y++) {
    const filter = filters[y % filters.length];
    rows.push(filter);
    for (let x = 0; x < stride; x++) {
      const a = px(y, x - channels), b = px(y - 1, x), c = px(y - 1, x - channels);
      const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c);
      const predictor = [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][filter];
      rows.push((px(y, x) - predictor) & 0xff);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = channels === 4 ? 6 : 2;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(Buffer.from(rows))),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const WIDTH = 4, HEIGHT = 5;
const rgbPixels = Array.from({ length: WIDTH * HEIGHT * 3 }, (_, i) => (i * 37 + 11) % 256);

describe("decodePng", () => {
  it("undoes every row filter", () => {
    const png = encodePng(WIDTH, HEIGHT, 3, rgbPixels, [0, 1, 2, 3, 4]);
    const decoded = decodePng(png);
    expect(decoded).toMatchObject({ width: WIDTH, height: HEIGHT });
    expect([...decoded.rgb]).toEqual(rgbPixels);
  });

  it("flattens transparency onto white", () => {
    // Opaque red, fully transparent, half-transparent black.
    const png = encodePng(3, 1, 4, [255, 0, 0, 255, 10, 20, 30, 0, 0, 0, 0, 128], [4]);
    expect([...decodePng(png).rgb]).toEqual([255, 0, 0, 255, 255, 255, 127, 127, 127]);
  });

  it("rejects what it can't read", () => {
    expect(() => decodePng(Buffer.from("not a png"))).toThrow("Not a PNG");
    const png = encodePng(1, 1, 3, [1, 2, 3], [0]);
    png[8 + 8 + 9] = 3; // IHDR colour type → palette
    expect(() => decodePng(png)).toThrow("Unsupported PNG");
  });
});

describe("pngToPdf", () => {
  const pdf = pngToPdf(encodePng(WIDTH, HEIGHT, 3, rgbPixels, [1]), "Convite — Ana");
  const text = pdf.toString("latin1");

  it("is a one-page A4 PDF with a valid cross-reference table", () => {
    expect(text.startsWith("%PDF-1.4\n")).toBe(true);
    expect(text.trimEnd().endsWith("%%EOF")).toBe(true);
    expect(text).toContain("/MediaBox [0 0 595.28 841.89]");
    expect(text).toContain("/Count 1");

    const startxref = Number(text.match(/startxref\n(\d+)/)![1]);
    expect(text.slice(startxref, startxref + 4)).toBe("xref");
    const offsets = [...text.slice(startxref).matchAll(/^(\d{10}) 00000 n $/gm)].map((m) => Number(m[1]));
    expect(offsets).toHaveLength(6);
    offsets.forEach((offset, i) => expect(text.slice(offset).startsWith(`${i + 1} 0 obj`)).toBe(true));
  });

  it("embeds the pixels, centred and scaled to fit inside the margins", () => {
    expect(text).toContain(`/Width ${WIDTH} /Height ${HEIGHT}`);
    const [, w, h, x, y] = text.match(/q ([\d.]+) 0 0 ([\d.]+) ([\d.]+) ([\d.]+) cm/)!.map(Number);
    expect(w / h).toBeCloseTo(WIDTH / HEIGHT, 2);
    expect(x).toBeCloseTo((595.28 - w) / 2, 1);
    expect(y).toBeCloseTo((841.89 - h) / 2, 1);
    expect(Math.min(x, y)).toBeGreaterThanOrEqual(42);

    const length = Number(text.match(/\/Subtype \/Image .*?\/Length (\d+)/)![1]);
    const start = text.indexOf("stream\n", text.indexOf("/Subtype /Image")) + "stream\n".length;
    expect([...inflateSync(pdf.subarray(start, start + length))]).toEqual(rgbPixels);
  });

  it("titles the document, accents included", () => {
    const hex = Buffer.from("﻿Convite — Ana", "utf16le").swap16().toString("hex");
    expect(text).toContain(`/Title <${hex}>`);
  });
});

describe("jpegPagesToPdf", () => {
  const page = (bytes: string, width = 1240, height = 1754) => ({ jpeg: Buffer.from(bytes, "latin1"), width, height });

  it("puts each JPEG on its own full A4 page, bytes as they are", () => {
    const pdf = jpegPagesToPdf([page("\xff\xd8JPEG-ONE\xff\xd9"), page("\xff\xd8JPEG-TWO\xff\xd9")], "Ana & Rui");
    const text = pdf.toString("latin1");
    expect(text.startsWith("%PDF-1.4")).toBe(true);
    expect(text).toContain("/Kids [3 0 R 6 0 R] /Count 2");
    expect(text.match(/\/Filter \/DCTDecode/g)).toHaveLength(2);
    expect(text).toContain("\xff\xd8JPEG-ONE\xff\xd9");
    expect(text).toContain("\xff\xd8JPEG-TWO\xff\xd9");
    // Drawn over the whole page.
    expect(text).toContain("q 595.28 0 0 841.89 0 0 cm /Im0 Do Q");
    expect(text).toContain(`/Title <${Buffer.from("\ufeffAna & Rui", "utf16le").swap16().toString("hex")}>`);
    // The cross-reference table points at each object.
    const offsets = [...text.matchAll(/(\d{10}) 00000 n/g)].map((m) => Number(m[1]));
    expect(offsets).toHaveLength(9);
    offsets.forEach((offset, i) => expect(text.slice(offset, offset + 12)).toMatch(new RegExp(`^${i + 1} 0 obj`)));
  });

  it("refuses an empty document", () => {
    expect(() => jpegPagesToPdf([])).toThrow();
  });
});
