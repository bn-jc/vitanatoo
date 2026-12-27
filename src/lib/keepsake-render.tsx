import type { CSSProperties, ReactNode } from "react";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import type { KeepsakeData, KeepsakeMessage, KeepsakePage, KeepsakePhoto } from "@/lib/keepsake";
import {
  FramedPhoto, Invitation, headingFamily, loadCardFonts, loadCardPhoto, type Palette,
} from "@/lib/rsvp-card-render";
import { jpegPagesToPdf, type JpegPage } from "@/lib/png-to-pdf";
import { logError } from "@/lib/logger";

/**
 * Draws the keepsake (src/lib/keepsake.ts) one A4 page at a time with
 * next/og, the same renderer and fonts as the confirmation card, and puts
 * the pages in a PDF. The opening page reuses the card's own opening and
 * photo frame, so the keepsake looks like the card and the invitation.
 *
 * next/og (satori) only understands flexbox and a subset of CSS: every
 * element with more than one child needs `display: flex`.
 */

/** A4 at 150 dpi: sharp enough to print, small enough to draw quickly. */
export const PAGE_SIZE = { width: 1240, height: 1754 };
const JPEG_QUALITY = 85;
/** Photos are shrunk to this before drawing: a phone's 4000px original
 * would only slow the renderer down and bloat the PDF. */
const PHOTO_MAX_SIDE = 1400;
const PHOTO_CONCURRENCY = 4;

const flex: CSSProperties = { display: "flex" };
const column: CSSProperties = { display: "flex", flexDirection: "column", alignItems: "center" };
const SANS = "Outfit";
const SERIF = "Playfair Display";
const SCRIPT = "Alex Brush";

/** Draws every page and returns the PDF. */
export async function renderKeepsakePdf(data: KeepsakeData): Promise<Buffer> {
  const [fonts, photos] = await Promise.all([loadCardFonts(), loadPhotos(data)]);
  const pages: JpegPage[] = [];
  // One page at a time: each is a full-page bitmap, and they add up.
  for (let i = 0; i < data.pages.length; i++) {
    const element = (
      <PageFrame data={data} number={i + 1} total={data.pages.length}>
        <PageBody data={data} page={data.pages[i]} photos={photos} />
      </PageFrame>
    );
    const png = Buffer.from(await new ImageResponse(element, { ...PAGE_SIZE, fonts }).arrayBuffer());
    const { data: jpeg, info } = await sharp(png)
      .flatten({ background: data.card.colors.bg })
      .jpeg({ quality: JPEG_QUALITY })
      .toBuffer({ resolveWithObject: true });
    pages.push({ jpeg, width: info.width, height: info.height });
  }
  return jpegPagesToPdf(pages, data.title);
}

/** Every photo the pages use, by URL, as a shrunken JPEG data URI; a photo
 * that can't be loaded is left out (its tile draws empty) rather than
 * failing the whole keepsake. */
async function loadPhotos(data: KeepsakeData): Promise<Map<string, string>> {
  const urls = new Set<string>();
  if (data.card.photoUrl) urls.add(data.card.photoUrl);
  for (const page of data.pages) {
    if (page.kind === "photos") page.photos.forEach((p) => urls.add(p.url));
    if ((page.kind === "story" || page.kind === "closing") && page.photo) urls.add(page.photo.url);
  }
  const queue = [...urls];
  const loaded = new Map<string, string>();
  await Promise.all(Array.from({ length: Math.min(PHOTO_CONCURRENCY, queue.length) }, async () => {
    for (let url = queue.shift(); url; url = queue.shift()) {
      const photo = await loadPhoto(url);
      if (photo) loaded.set(url, photo);
    }
  }));
  return loaded;
}

async function loadPhoto(url: string): Promise<string | null> {
  const dataUri = await loadCardPhoto(url);
  if (!dataUri) return null;
  try {
    const original = Buffer.from(dataUri.slice(dataUri.indexOf(",") + 1), "base64");
    const small = await sharp(original)
      .rotate()
      .resize(PHOTO_MAX_SIDE, PHOTO_MAX_SIDE, { fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 82 })
      .toBuffer();
    return `data:image/jpeg;base64,${small.toString("base64")}`;
  } catch (error) {
    logError("Keepsake", `Couldn't shrink a photo (${url}): ${error}`);
    return dataUri;
  }
}

function palette(data: KeepsakeData): Palette {
  const c = data.card.colors;
  return { accent: c.primary, text: c.text, soft: c.muted, pillBg: `${c.primary}1F`, onAccent: c.bg };
}

/** The page: the invitation's background, its frame (per border style) and
 * a footer with the names, date and page number. */
function PageFrame({ data, number, total, children }: { data: KeepsakeData; number: number; total: number; children: ReactNode }) {
  const c = data.card.colors;
  const frame = data.card.borderStyle === "none" ? null : (
    <div style={{ ...flex, position: "absolute", top: 40, left: 40, right: 40, bottom: 40, border: `2px solid ${c.primary}66`, borderRadius: 6 }}>
      {data.card.borderStyle === "ornate" && (
        <div style={{ ...flex, position: "absolute", top: 10, left: 10, right: 10, bottom: 10, border: `1px solid ${c.primary}44`, borderRadius: 4 }} />
      )}
    </div>
  );
  const footer = [data.title, data.dateText].filter(Boolean).join(" · ");
  return (
    <div style={{ ...flex, position: "relative", width: "100%", height: "100%", background: c.bg, color: c.text }}>
      {frame}
      <div style={{ ...column, position: "absolute", top: 100, left: 110, right: 110, bottom: 150 }}>
        {children}
      </div>
      <div style={{ ...flex, position: "absolute", left: 110, right: 110, bottom: 78, justifyContent: "space-between", alignItems: "center", fontFamily: SANS, fontSize: 19, letterSpacing: 3, color: c.muted }}>
        <span>{footer.toUpperCase().replace(/ /g, "\u00a0")}</span>
        <span>{`${number} / ${total}`}</span>
      </div>
    </div>
  );
}

function PageBody({ data, page, photos }: { data: KeepsakeData; page: KeepsakePage; photos: Map<string, string> }) {
  switch (page.kind) {
    case "cover": return <CoverPage data={data} photos={photos} />;
    case "programme": return <ProgrammePage data={data} page={page} />;
    case "story": return <StoryPage data={data} page={page} photos={photos} />;
    case "photos": return <PhotosPage data={data} page={page} photos={photos} />;
    case "messages": return <MessagesPage data={data} page={page} />;
    case "closing": return <ClosingPage data={data} page={page} photos={photos} />;
  }
}

/** The invitation's opening, as on the confirmation card: parents,
 * "Convidam-vos ao", the event in script, the photo in its frame, the date,
 * the place and the verse. */
function CoverPage({ data, photos }: { data: KeepsakeData; photos: Map<string, string> }) {
  const p = palette(data);
  const photo = data.card.photoUrl ? photos.get(data.card.photoUrl) : undefined;
  return (
    <div style={{ ...column, width: "100%", height: "100%", justifyContent: "space-around" }}>
      <Invitation data={data.card} palette={p} />
      {photo && <FramedPhoto src={photo} position={data.card.photoPosition} shape={data.card.photoShape} borderStyle={data.card.borderStyle} color={p.accent} scale={1.15} />}
      <div style={{ ...column, maxWidth: 960 }}>
        {data.dateText && (
          <div style={{ ...flex, fontFamily: SANS, fontWeight: 600, fontSize: 28, letterSpacing: 5, color: p.accent, textAlign: "center" }}>
            {data.dateText.toUpperCase().replace(/ /g, "\u00a0")}
          </div>
        )}
        {data.location && (
          <div style={{ ...flex, marginTop: 12, fontFamily: SERIF, fontStyle: "italic", fontSize: 30, color: p.soft, textAlign: "center" }}>{data.location}</div>
        )}
        {data.verse && (
          <div style={{ ...column, marginTop: 36, maxWidth: 820 }}>
            <div style={{ ...flex, fontFamily: SERIF, fontStyle: "italic", fontSize: 28, lineHeight: 1.5, color: p.text, textAlign: "center", whiteSpace: "pre-wrap" }}>{`“${data.verse}”`}</div>
            {data.verseRef && <div style={{ ...flex, marginTop: 10, fontFamily: SANS, fontSize: 21, letterSpacing: 4, color: p.soft }}>{data.verseRef.toUpperCase()}</div>}
          </div>
        )}
      </div>
    </div>
  );
}

/** A page's heading: the section's own title from the invitation, in the
 * heading font, over a small ornament; "(continuação)" on its later pages. */
function SectionTitle({ data, title, continued }: { data: KeepsakeData; title: string; continued: boolean }) {
  const c = data.card.colors;
  return (
    <div style={{ ...column, marginBottom: 44 }}>
      <div style={{ ...flex, fontFamily: headingFamily(data.card.headingFont), fontWeight: 700, fontSize: title.length > 24 ? 52 : 62, color: c.primary, textAlign: "center" }}>{title}</div>
      <div style={{ ...flex, alignItems: "center", gap: 14, marginTop: 16 }}>
        <div style={{ ...flex, width: 90, height: 2, background: `${c.primary}88` }} />
        <div style={{ ...flex, width: 12, height: 12, background: c.primary, transform: "rotate(45deg)" }} />
        <div style={{ ...flex, width: 90, height: 2, background: `${c.primary}88` }} />
      </div>
      {continued && <div style={{ ...flex, marginTop: 14, fontFamily: SERIF, fontStyle: "italic", fontSize: 24, color: c.muted }}>(continuação)</div>}
    </div>
  );
}

function ProgrammePage({ data, page }: { data: KeepsakeData; page: Extract<KeepsakePage, { kind: "programme" }> }) {
  const c = data.card.colors;
  return (
    <div style={{ ...column, width: "100%", height: "100%" }}>
      <SectionTitle data={data} title={page.title} continued={page.continued} />
      <div style={{ ...column, width: "100%", flexGrow: 1, justifyContent: "center", gap: 34 }}>
        {page.items.map((item) => (
          <div key={item.id} style={{ ...column, maxWidth: 900 }}>
            {item.time?.trim() && <div style={{ ...flex, fontFamily: SANS, fontWeight: 600, fontSize: 30, letterSpacing: 4, color: c.primary }}>{item.time.trim()}</div>}
            {item.title?.trim() && <div style={{ ...flex, marginTop: 4, fontFamily: headingFamily(data.card.headingFont), fontWeight: 700, fontSize: 40, color: c.text, textAlign: "center" }}>{item.title.trim()}</div>}
            {item.location?.trim() && <div style={{ ...flex, marginTop: 6, fontFamily: SERIF, fontStyle: "italic", fontSize: 27, color: c.muted, textAlign: "center" }}>{item.location.trim()}</div>}
            {item.directions?.trim() && <div style={{ ...flex, marginTop: 4, fontFamily: SANS, fontSize: 22, color: c.muted, textAlign: "center" }}>{item.directions.trim()}</div>}
          </div>
        ))}
      </div>
      {(page.note || page.dressCode) && (
        <div style={{ ...column, marginTop: 50, marginBottom: 40, maxWidth: 860 }}>
          {page.note && <div style={{ ...flex, fontFamily: SERIF, fontStyle: "italic", fontSize: 27, lineHeight: 1.5, color: c.text, textAlign: "center" }}>{page.note}</div>}
          {page.dressCode && (
            <div style={{ ...column, marginTop: page.note ? 34 : 0, padding: "18px 44px", border: `2px solid ${c.primary}`, borderRadius: 999 }}>
              <div style={{ ...flex, fontFamily: SANS, fontWeight: 600, fontSize: 18, letterSpacing: 6, color: c.muted }}>DRESS CODE</div>
              <div style={{ ...flex, marginTop: 4, fontFamily: headingFamily(data.card.headingFont), fontWeight: 700, fontSize: 32, color: c.primary, textAlign: "center", whiteSpace: "pre-wrap" }}>{page.dressCode}</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function StoryPage({ data, page, photos }: { data: KeepsakeData; page: Extract<KeepsakePage, { kind: "story" }>; photos: Map<string, string> }) {
  const c = data.card.colors;
  const photo = page.photo ? photos.get(page.photo.url) : undefined;
  return (
    <div style={{ ...column, width: "100%", height: "100%" }}>
      <SectionTitle data={data} title={page.title} continued={page.continued} />
      {photo && page.photo && (
        <div style={{ ...flex, marginBottom: 40 }}>
          <FramedPhoto src={photo} position={page.photo.position} shape={data.card.photoShape} borderStyle={data.card.borderStyle} color={c.primary} scale={0.95} />
        </div>
      )}
      <div style={{ ...flex, flexDirection: "column", width: "100%", maxWidth: 940, gap: 22 }}>
        {page.paragraphs.map((p, i) => (
          <div key={i} style={{ ...flex, fontFamily: SERIF, fontSize: 29, lineHeight: 1.6, color: c.text, textAlign: "justify" }}>{p}</div>
        ))}
      </div>
    </div>
  );
}

function PhotosPage({ data, page, photos }: { data: KeepsakeData; page: Extract<KeepsakePage, { kind: "photos" }>; photos: Map<string, string> }) {
  const n = page.photos.length;
  // One photo: the whole page; two: one above the other; three or four: a 2×2 grid.
  const size = n === 1 ? { w: 1000, h: 1180 } : n === 2 ? { w: 900, h: 560 } : { w: 485, h: 600 };
  // Room for captions under every photo once any has one, so a row's photos line up.
  const captionRoom = page.photos.some((p) => p.caption) ? 44 : 0;
  return (
    <div style={{ ...column, width: "100%", height: "100%" }}>
      <SectionTitle data={data} title={page.title} continued={page.continued} />
      <div style={{ ...flex, flexWrap: "wrap", justifyContent: "center", gap: 30, width: "100%" }}>
        {page.photos.map((photo, i) => (
          <PhotoTile key={i} data={data} photo={photo} src={photos.get(photo.url)} width={size.w} height={size.h} captionRoom={captionRoom} />
        ))}
      </div>
    </div>
  );
}

function PhotoTile({ data, photo, src, width, height, captionRoom }: { data: KeepsakeData; photo: KeepsakePhoto; src?: string; width: number; height: number; captionRoom: number }) {
  const c = data.card.colors;
  return (
    <div style={{ ...column, width, height }}>
      {src ? (
        <img alt="" src={src} width={width} height={height - captionRoom} style={{ objectFit: "cover", objectPosition: photo.position, borderRadius: 14 }} />
      ) : (
        <div style={{ ...flex, width, height: height - captionRoom, borderRadius: 14, background: c.card }} />
      )}
      {photo.caption && (
        <div style={{ ...flex, marginTop: 10, fontFamily: SERIF, fontStyle: "italic", fontSize: 22, color: c.muted, textAlign: "center", maxWidth: width }}>
          {photo.caption.length > 70 ? `${photo.caption.slice(0, 68)}…` : photo.caption}
        </div>
      )}
    </div>
  );
}

function MessagesPage({ data, page }: { data: KeepsakeData; page: Extract<KeepsakePage, { kind: "messages" }> }) {
  return (
    <div style={{ ...column, width: "100%", height: "100%" }}>
      <SectionTitle data={data} title={page.title} continued={page.continued} />
      <div style={{ ...flex, flexDirection: "column", width: "100%", gap: 26 }}>
        {page.messages.map((m, i) => <MessageCard key={i} data={data} message={m} />)}
      </div>
    </div>
  );
}

function MessageCard({ data, message }: { data: KeepsakeData; message: KeepsakeMessage }) {
  const c = data.card.colors;
  return (
    <div style={{ ...flex, flexDirection: "column", padding: "26px 34px", background: c.card, borderRadius: 16, borderLeft: `6px solid ${c.primary}` }}>
      <div style={{ ...flex, fontFamily: SERIF, fontStyle: "italic", fontSize: 27, lineHeight: 1.5, color: c.text, whiteSpace: "pre-wrap" }}>{message.content}</div>
      <div style={{ ...flex, marginTop: 14, justifyContent: "space-between", alignItems: "baseline" }}>
        <span style={{ fontFamily: SANS, fontWeight: 600, fontSize: 23, color: c.primary }}>{message.author ? `— ${message.author}` : ""}</span>
        <span style={{ fontFamily: SANS, fontSize: 19, color: c.muted }}>{message.dateText}</span>
      </div>
    </div>
  );
}

/** The invitation's closing photo and words, and the couple's note signed
 * with their names. */
function ClosingPage({ data, page, photos }: { data: KeepsakeData; page: Extract<KeepsakePage, { kind: "closing" }>; photos: Map<string, string> }) {
  const c = data.card.colors;
  const photo = page.photo ? photos.get(page.photo.url) : undefined;
  return (
    <div style={{ ...column, width: "100%", height: "100%", justifyContent: "center", gap: 46 }}>
      {photo && page.photo && (
        <img alt="" src={photo} width={960} height={page.text || page.note ? 820 : 1180} style={{ objectFit: "cover", objectPosition: page.photo.position, borderRadius: 18 }} />
      )}
      {(page.text || page.signature) && (
        <div style={{ ...column, maxWidth: 900 }}>
          {page.text && <div style={{ ...flex, fontFamily: SERIF, fontStyle: "italic", fontSize: 30, lineHeight: 1.55, color: c.text, textAlign: "center", whiteSpace: "pre-wrap" }}>{page.text}</div>}
          {page.signature && <div style={{ ...flex, marginTop: 14, fontFamily: SCRIPT, fontSize: 58, color: c.primary, textAlign: "center", whiteSpace: "pre-wrap" }}>{page.signature}</div>}
        </div>
      )}
      {page.note && (
        <div style={{ ...column, maxWidth: 900, padding: "36px 48px", background: c.card, borderRadius: 18 }}>
          <div style={{ ...flex, fontFamily: SERIF, fontStyle: "italic", fontSize: 29, lineHeight: 1.55, color: c.text, textAlign: "center", whiteSpace: "pre-wrap" }}>{page.note}</div>
          {page.noteSignature && <div style={{ ...flex, marginTop: 14, fontFamily: SCRIPT, fontSize: 56, color: c.primary }}>{page.noteSignature}</div>}
        </div>
      )}
    </div>
  );
}
