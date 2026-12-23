import type { Invitation, ProgramItem } from "@/lib/invitations";
import { formatDateBeautifully } from "@/lib/date-utils";
import { invitationNames } from "@/lib/couple-names";
import { isBirthday } from "@/lib/invitation-types";
import { photoPosition } from "@/lib/cover-focus";
import { buildRsvpCardData, type RsvpCardData } from "@/lib/rsvp-card";
import { stripFormatting } from "@/lib/richText";

/**
 * The invitation's keepsake: everything it holds — the opening, the
 * programme, the story, every photo and every approved message from the
 * mural — as an A4 PDF in the invitation's own look (its template's colours
 * and heading font, its photo shape and frame, in the card theme the couple
 * chose for the confirmation card, since a PDF can't follow light/dark
 * either). Downloaded by the owner from the dashboard
 * (GET /api/invitations/[id]/keepsake).
 *
 * This module decides what goes on which page; drawing the pages is
 * src/lib/keepsake-render.tsx, putting them in a PDF jpegPagesToPdf().
 */

export interface KeepsakeMessage {
  author: string;
  content: string;
  /** e.g. "12 de março de 2027". */
  dateText: string;
}

export interface KeepsakePhoto {
  url: string;
  caption: string;
  /** CSS object-position: the focus the couple chose for it. */
  position: string;
}

export type KeepsakePage =
  /** The invitation's opening: parents, "Convidam-vos ao", the photo, names, date. */
  | { kind: "cover" }
  | { kind: "programme"; title: string; items: ProgramItem[]; note: string; dressCode: string; continued: boolean }
  | { kind: "story"; title: string; paragraphs: string[]; photo: KeepsakePhoto | null; continued: boolean }
  | { kind: "photos"; title: string; photos: KeepsakePhoto[]; continued: boolean }
  | { kind: "messages"; title: string; messages: KeepsakeMessage[]; continued: boolean }
  | { kind: "closing"; photo: KeepsakePhoto | null; text: string; signature: string; note: string; noteSignature: string };

export interface KeepsakeData {
  /** The PDF's title and the footer's: "Ana & Rui", or the birthday's name. */
  title: string;
  /** e.g. "Sábado, 28 de Novembro de 2026"; empty without a date. */
  dateText: string;
  /** What the confirmation card shows (its colours, heading font, photo,
   * photo shape and frame, the opening's texts): the keepsake is drawn from
   * the same, so the two read alike. Its guest-specific parts aren't used. */
  card: RsvpCardData;
  /** The location line under the date on the cover ("" when none). */
  location: string;
  verse: string;
  verseRef: string;
  pages: KeepsakePage[];
}

/** Guestbook messages as the route reads them from the database. */
export interface KeepsakeMessageRow {
  author: string;
  content: string;
  createdAt: Date | string;
}

// How much fits on a page (A4 at 1240×1754, keepsake-render's sizes).
const PROGRAMME_PER_PAGE = 7;
const PHOTOS_PER_PAGE = 4;
/** Characters of story per page: less on the page with the photo. */
const STORY_CHARS = { withPhoto: 1100, alone: 2300 };
/** Messages are laid out by estimated height, in px of keepsake-render's
 * page: a line of text (27px at 1.5) holds about MESSAGE_LINE_CHARS
 * characters, each card adds its padding, name row and the gap, and a page
 * has MESSAGE_PAGE_HEIGHT under its title. */
const MESSAGE_LINE_CHARS = 72;
const MESSAGE_LINE_HEIGHT = 41;
const MESSAGE_CARD_EXTRA = 112;
const MESSAGE_PAGE_HEIGHT = 1300;
/** One very long message is cut to fit a page on its own. */
const MESSAGE_MAX_CHARS = 1500;

export function buildKeepsakeData(inv: Invitation, messages: KeepsakeMessageRow[]): KeepsakeData {
  const card = buildRsvpCardData(inv, { name: "", count: 1 }, "framed");

  const pages: KeepsakePage[] = [{ kind: "cover" }];

  const programmeItems = inv.showProgram ? (inv.programItems ?? []).filter((i) => i.time?.trim() || i.title?.trim()) : [];
  const programNote = plain(stripFormatting(inv.programNote ?? ""));
  const dressCode = plain(inv.dressCode);
  if (programmeItems.length > 0 || dressCode) {
    const chunks = chunk(programmeItems, PROGRAMME_PER_PAGE);
    if (chunks.length === 0) chunks.push([]);
    chunks.forEach((items, i) => {
      const last = i === chunks.length - 1;
      pages.push({
        kind: "programme",
        title: inv.programTitle?.trim() || "Programa do Dia",
        items,
        note: last ? programNote : "",
        dressCode: last ? dressCode : "",
        continued: i > 0,
      });
    });
  }

  const storyParagraphs = inv.showStory ? paragraphs(inv.storyContent) : [];
  const storyPhoto = inv.showStory && inv.storyImage ? { url: inv.storyImage, caption: "", position: photoPosition(inv.storyFocus) } : null;
  if (storyParagraphs.length > 0 || storyPhoto) {
    const title = inv.storyTitle?.trim() || (isBirthday(inv) ? "A história" : "A nossa história");
    splitStory(storyParagraphs, !!storyPhoto).forEach((paras, i) => {
      pages.push({ kind: "story", title, paragraphs: paras, photo: i === 0 ? storyPhoto : null, continued: i > 0 });
    });
  }

  const photos: KeepsakePhoto[] = (inv.showGallery === false ? [] : inv.galleryImages ?? [])
    .filter((img) => typeof img?.url === "string" && img.url.trim() !== "")
    .map((img) => ({ url: img.url, caption: plain(img.caption), position: photoPosition(img.focus) }));
  chunk(photos, PHOTOS_PER_PAGE).forEach((group, i) => {
    pages.push({ kind: "photos", title: inv.galleryTitle?.trim() || "Galeria de Fotos", photos: group, continued: i > 0 });
  });

  const closingPhoto = inv.closingImage ? { url: inv.closingImage, caption: "", position: photoPosition(inv.closingFocus) } : null;
  const closingText = plain(stripFormatting(inv.closingText ?? ""), { keepLines: true });
  const note = plain(stripFormatting(inv.coupleNote ?? ""), { keepLines: true });
  if (closingPhoto || closingText || note) {
    pages.push({
      kind: "closing",
      photo: closingPhoto,
      text: closingText,
      signature: plain(inv.closingSignature),
      note,
      noteSignature: note ? invitationNames(inv) : "",
    });
  }

  // Always last, after the closing: the messages run on for as many pages as
  // there are, and shouldn't come between the invitation's own sections.
  const keepsakeMessages = messages
    .map((m) => ({ author: plain(m.author), content: cut(plain(m.content, { keepLines: true }), MESSAGE_MAX_CHARS), dateText: formatShortDate(m.createdAt) }))
    .filter((m) => m.content);
  splitMessages(keepsakeMessages).forEach((group, i) => {
    pages.push({ kind: "messages", title: inv.messagesTitle?.trim() || "Felicitações", messages: group, continued: i > 0 });
  });

  return {
    title: invitationNames(inv) || inv.title,
    dateText: inv.eventDate ? formatDateBeautifully(inv.eventDate) : "",
    card,
    location: plain(inv.location),
    verse: plain(inv.verseText, { keepLines: true }),
    verseRef: plain(inv.verseRef),
    pages,
  };
}

export function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

/** Messages to pages: as many as their estimated height allows, always at
 * least one per page. */
export function splitMessages(messages: KeepsakeMessage[]): KeepsakeMessage[][] {
  const pages: KeepsakeMessage[][] = [];
  let page: KeepsakeMessage[] = [];
  let used = 0;
  for (const m of messages) {
    const cost = messageHeight(m.content);
    if (page.length > 0 && used + cost > MESSAGE_PAGE_HEIGHT) {
      pages.push(page);
      page = [];
      used = 0;
    }
    page.push(m);
    used += cost;
  }
  if (page.length > 0) pages.push(page);
  return pages;
}

/** About how tall a message's card is drawn, in px. */
export function messageHeight(content: string): number {
  const lines = content.split("\n").reduce((sum, line) => sum + Math.max(1, Math.ceil(line.length / MESSAGE_LINE_CHARS)), 0);
  return lines * MESSAGE_LINE_HEIGHT + MESSAGE_CARD_EXTRA;
}

/** The story's paragraphs to pages; a paragraph too long for one page is
 * cut at a sentence (or word) and carried on. With a photo, the first page
 * has room for less. Always one page, even with no text (the photo alone). */
export function splitStory(paras: string[], withPhoto: boolean): string[][] {
  const pages: string[][] = [[]];
  let room = withPhoto ? STORY_CHARS.withPhoto : STORY_CHARS.alone;
  const queue = [...paras];
  while (queue.length > 0) {
    const para = queue.shift()!;
    const page = pages[pages.length - 1];
    if (para.length <= room) {
      page.push(para);
      room -= para.length + 80;
      continue;
    }
    // Too long for what's left: fill the page with its start when there's
    // real room (or the page is empty), else start it on the next page.
    if (room > 300 || page.length === 0) {
      const [head, tail] = cutAt(para, room);
      page.push(head);
      queue.unshift(tail);
    } else {
      queue.unshift(para);
    }
    pages.push([]);
    room = STORY_CHARS.alone;
  }
  if (pages.length > 1 && pages[pages.length - 1].length === 0) pages.pop();
  return pages;
}

/** Splits at the last sentence end (else space) before `max`. */
function cutAt(text: string, max: number): [string, string] {
  const slice = text.slice(0, max);
  let at = Math.max(slice.lastIndexOf(". "), slice.lastIndexOf("! "), slice.lastIndexOf("? "));
  if (at > max / 2) at += 1;
  else at = slice.lastIndexOf(" ") > max / 2 ? slice.lastIndexOf(" ") : max;
  return [text.slice(0, at).trim(), text.slice(at).trim()];
}

function cut(text: string, max: number): string {
  return text.length <= max ? text : `${cutAt(text, max)[0]}…`;
}

/** A story text (Settings > Textos) as plain paragraphs: without its
 * bold and italic marks (src/lib/richText.tsx) or [center]-style
 * alignment prefixes. */
export function paragraphs(text?: string | null): string[] {
  return (text ?? "")
    .split("\n")
    .map((p) => plain(stripFormatting(p)))
    .filter(Boolean);
}

/**
 * Text as the page renderer can draw it: spaces tidied and emoji dropped.
 * The renderer has only the bundled Latin fonts, and fetching emoji images
 * is no option on an instance without outbound internet.
 */
export function plain(text?: string | null, { keepLines = false }: { keepLines?: boolean } = {}): string {
  if (!text) return "";
  const out = text.replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}\uFE0E\uFE0F\u200D\u20E3]/gu, "");
  return keepLines
    ? out.split("\n").map((l) => l.replace(/[ \t]+/g, " ").trim()).join("\n").replace(/\n{3,}/g, "\n\n").trim()
    : out.replace(/\s+/g, " ").trim();
}

const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

function formatShortDate(value: Date | string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getUTCDate()} de ${MONTHS[d.getUTCMonth()]} de ${d.getUTCFullYear()}`;
}
