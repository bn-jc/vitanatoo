import { inflateSync, deflateSync } from "node:zlib";

/**
 * Wraps a PNG in a one-page, print-ready A4 PDF: the image centred and
 * scaled to fit inside the margins. Used for the printable RSVP confirmation
 * card (GET /api/guests/[id]/rsvp-card?format=pdf); jpegPagesToPdf below
 * makes the multi-page keepsake.
 *
 * Hand-rolled rather than a PDF library: one image on one page needs only a
 * handful of objects. Handles what next/og produces (8-bit RGB or RGBA,
 * not interlaced); transparency is flattened onto white, as it prints.
 */

/** A4 portrait, in PDF points (1/72 in). */
const PAGE = { width: 595.28, height: 841.89 };
/** 15 mm. */
const MARGIN = 42.52;

interface DecodedPng {
  width: number;
  height: number;
  /** Width × height × 3 bytes, alpha already composited onto white. */
  rgb: Buffer;
}

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

export function decodePng(png: Buffer): DecodedPng {
  if (png.length < 8 || !png.subarray(0, 8).equals(PNG_SIGNATURE)) throw new Error("Not a PNG");

  let width = 0, height = 0, bitDepth = 0, colorType = 0, interlace = 0;
  const idat: Buffer[] = [];
  for (let pos = 8; pos + 8 <= png.length;) {
    const length = png.readUInt32BE(pos);
    const type = png.toString("latin1", pos + 4, pos + 8);
    const data = png.subarray(pos + 8, pos + 8 + length);
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
      interlace = data[12];
    } else if (type === "IDAT") {
      idat.push(data);
    } else if (type === "IEND") {
      break;
    }
    pos += 12 + length;
  }
  if (!width || !height) throw new Error("PNG has no IHDR");
  if (bitDepth !== 8 || (colorType !== 2 && colorType !== 6) || interlace !== 0) {
    throw new Error(`Unsupported PNG (bit depth ${bitDepth}, colour type ${colorType}, interlace ${interlace})`);
  }

  const channels = colorType === 6 ? 4 : 3;
  const stride = width * channels;
  const raw = inflateSync(Buffer.concat(idat));
  if (raw.length < (stride + 1) * height) throw new Error("PNG data is truncated");

  // Undo the per-row filters (PNG spec §9).
  const pixels = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const src = y * (stride + 1) + 1;
    const row = y * stride;
    const prev = row - stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? pixels[row + x - channels] : 0;
      const b = y > 0 ? pixels[prev + x] : 0;
      const c = x >= channels && y > 0 ? pixels[prev + x - channels] : 0;
      let predictor: number;
      switch (filter) {
        case 0: predictor = 0; break;
        case 1: predictor = a; break;
        case 2: predictor = b; break;
        case 3: predictor = (a + b) >> 1; break;
        case 4: {
          const p = a + b - c;
          const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
          predictor = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
          break;
        }
        default: throw new Error(`Bad PNG filter ${filter}`);
      }
      pixels[row + x] = (raw[src + x] + predictor) & 0xff;
    }
  }

  if (channels === 3) return { width, height, rgb: pixels };

  const rgb = Buffer.alloc(width * height * 3);
  for (let i = 0, j = 0; i < pixels.length; i += 4, j += 3) {
    const alpha = pixels[i + 3];
    for (let k = 0; k < 3; k++) {
      rgb[j + k] = Math.round((pixels[i + k] * alpha + 255 * (255 - alpha)) / 255);
    }
  }
  return { width, height, rgb };
}

const fmt = (n: number) => Number(n.toFixed(2)).toString();

export function pngToPdf(png: Buffer, title?: string): Buffer {
  const { width, height, rgb } = decodePng(png);

  const scale = Math.min((PAGE.width - 2 * MARGIN) / width, (PAGE.height - 2 * MARGIN) / height);
  const drawW = width * scale;
  const drawH = height * scale;
  const x = (PAGE.width - drawW) / 2;
  const y = (PAGE.height - drawH) / 2;

  const content = Buffer.from(`q ${fmt(drawW)} 0 0 ${fmt(drawH)} ${fmt(x)} ${fmt(y)} cm /Im0 Do Q\n`, "latin1");
  const image = deflateSync(rgb);

  const objects: Buffer[] = [
    Buffer.from("<< /Type /Catalog /Pages 2 0 R >>"),
    Buffer.from("<< /Type /Pages /Kids [3 0 R] /Count 1 >>"),
    Buffer.from(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${fmt(PAGE.width)} ${fmt(PAGE.height)}] ` +
      "/Resources << /XObject << /Im0 5 0 R >> >> /Contents 4 0 R >>"
    ),
    stream("", content),
    stream(`/Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode `, image),
    info(title),
  ];
  return writePdf(objects);
}

/** One page of jpegPagesToPdf: an RGB JPEG and its size in pixels. */
export interface JpegPage {
  jpeg: Buffer;
  width: number;
  height: number;
}

/**
 * Puts JPEG images one per A4 portrait page, each filling the whole page
 * (they're drawn at A4's proportions, src/lib/keepsake-render.tsx). The
 * JPEG bytes go in as they are (DCTDecode), so photo pages stay a fraction
 * of the size a flattened PNG would be. Used for the invitation's keepsake
 * PDF (GET /api/invitations/[id]/keepsake).
 */
export function jpegPagesToPdf(pages: JpegPage[], title?: string): Buffer {
  if (pages.length === 0) throw new Error("A PDF needs at least one page");
  // Objects: 1 catalog, 2 pages, then per page its page, content and image; the info last.
  const pageObj = (i: number) => 3 + i * 3;
  const mediaBox = `/MediaBox [0 0 ${fmt(PAGE.width)} ${fmt(PAGE.height)}]`;
  const objects: Buffer[] = [
    Buffer.from("<< /Type /Catalog /Pages 2 0 R >>"),
    Buffer.from(`<< /Type /Pages /Kids [${pages.map((_, i) => `${pageObj(i)} 0 R`).join(" ")}] /Count ${pages.length} >>`),
  ];
  const content = Buffer.from(`q ${fmt(PAGE.width)} 0 0 ${fmt(PAGE.height)} 0 0 cm /Im0 Do Q\n`, "latin1");
  pages.forEach((page, i) => {
    objects.push(
      Buffer.from(
        `<< /Type /Page /Parent 2 0 R ${mediaBox} ` +
        `/Resources << /XObject << /Im0 ${pageObj(i) + 2} 0 R >> >> /Contents ${pageObj(i) + 1} 0 R >>`
      ),
      stream("", content),
      stream(`/Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode `, page.jpeg),
    );
  });
  objects.push(info(title));
  return writePdf(objects);
}

function stream(dict: string, data: Buffer): Buffer {
  return Buffer.concat([Buffer.from(`<< ${dict}/Length ${data.length} >>\nstream\n`), data, Buffer.from("\nendstream")]);
}

/** The document's info dictionary; the title in UTF-16BE with a BOM, so
 * accented names survive. */
function info(title?: string): Buffer {
  const pdfText = (text: string) => `<${Buffer.from(`\ufeff${text}`, "utf16le").swap16().toString("hex")}>`;
  return Buffer.from(`<< /Producer (Vitana)${title ? ` /Title ${pdfText(title)}` : ""} >>`);
}

/** Numbers the objects 1..n in order (the info dictionary last) and writes
 * the header, the objects, the cross-reference table and the trailer. */
function writePdf(objects: Buffer[]): Buffer {
  const chunks: Buffer[] = [Buffer.from("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n", "latin1")];
  let offset = chunks[0].length;
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(offset);
    const obj = Buffer.concat([Buffer.from(`${i + 1} 0 obj\n`), body, Buffer.from("\nendobj\n")]);
    chunks.push(obj);
    offset += obj.length;
  });

  const xref =
    `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n` +
    offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("") +
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info ${objects.length} 0 R >>\nstartxref\n${offset}\n%%EOF\n`;
  chunks.push(Buffer.from(xref, "latin1"));

  return Buffer.concat(chunks);
}
