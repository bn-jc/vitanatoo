import type { Invitation } from "./invitation-model";
import { ANNIVERSARY_STARTER_WORDS, DEFAULT_STORY, defaultHeroMessage } from "./default-words";
import { getTemplate, STARTER_WORDS, type StarterWord, type TemplateStarter } from "./templates";

/** Everything a template may set on the invitation that picks it. */
type SetupFields = Pick<
  Invitation,
  "splashStyle" | "splashReveal" | "galleryLayout" | "programStyle" | "dateStyle" | "photoShape" | "borderStyle" | "specialEffect" | "layout" | "decoration"
> & Required<NonNullable<TemplateStarter["options"]>>;

/** The same fields as the database's own defaults (prisma/schema.prisma). */
const DEFAULTS: SetupFields = {
  splashStyle: "envelope",
  splashReveal: false,
  galleryLayout: "grid",
  programStyle: null,
  dateStyle: null,
  photoShape: "square",
  borderStyle: "thin",
  specialEffect: "none",
  layout: "centered", // follow the template (resolveLayout)
  decoration: null, // follow the template (resolveDecoration)
  askAttendingCount: false,
  askCompanionNames: false,
  showSeatMap: false,
  openTheme: null,
  openingNames: false,
  inviteImageStyle: null,
  rsvpCardStyle: "framed",
  rsvpCardTheme: "light",
};

/**
 * The words an invitation has before anyone writes its own: the database's
 * defaults, the ones createInvitation() and birthdayInvitationDefaults()
 * send. Only these (or none) make way for a template's words; the first is
 * what's put back when the next template has none of its own.
 */
const GENERIC_WORDS: Record<StarterWord, (string | null)[]> = {
  splashIntro: ["Convite de Casamento", "Convite de Aniversário"],
  splashButton: ["Abrir Convite", "Abrir o convite"],
  coupleTitle: ["Dois Caminhos, Um Destino"],
  coupleSubtitle: ["Onde o amor se une para sempre"],
  // With Mpingo Real's first words, from before its day began in the morning.
  message: [null, "Uma noite, uma promessa e as pessoas de quem mais gostamos. Vistam-se a rigor e venham brindar connosco.", defaultHeroMessage("wedding"), defaultHeroMessage("birthday")],
  storyTitle: ["Nossa História"],
  storyContent: [DEFAULT_STORY],
  programTitle: ["Programa do Dia", "A Noite", "Programa"],
  programNote: [null],
  galleryTitle: ["Galeria de Fotos", "Momentos"],
  rsvpTitle: ["Confirmar Presença", "Confirme a sua presença"],
  verseText: [null],
  verseRef: [null],
  dressCode: [null],
  coupleNote: [null],
  closingText: [null],
};

/**
 * What a template turns on: its own photo shape, border and effect (the
 * invitation stores its own of those from the start, so without this the
 * template's would never show), the options its demo shows off, and its
 * `setup` or its own cover (regal) if it has one.
 */
function setupFields(templateId: string): Partial<SetupFields> {
  const { setup, styles, starter } = getTemplate(templateId);
  return {
    ...(setup ? { ...DEFAULTS, ...setup } : styles.splash ? { splashStyle: styles.splash } : {}),
    photoShape: styles.photoShape,
    borderStyle: styles.borderStyle,
    specialEffect: styles.specialEffect ?? "none",
    ...starter?.options,
  };
}

/** The template's words for this type: a wedding anniversary keeps its own where the template's are about getting married. */
function starterWords(templateId: string, type?: string | null): NonNullable<TemplateStarter["words"]> {
  const words = getTemplate(templateId).starter?.words ?? {};
  if (type !== "anniversary") return words;
  return Object.fromEntries(Object.entries(words).filter(([key]) => !(key in ANNIVERSARY_STARTER_WORDS)));
}

/** The template's words, wherever the invitation still has generic ones, or the last template's. */
function switchedWords(inv: Partial<Invitation>, templateId: string): Partial<Invitation> {
  const before = starterWords(inv.templateId || "onyx", inv.type);
  const after = starterWords(templateId, inv.type);
  // A birthday goes back to its own generic words, not the wedding's.
  const generic = (key: StarterWord) => (inv.type === "birthday" ? GENERIC_WORDS[key].at(-1) : GENERIC_WORDS[key][0]) ?? null;
  // Texts typed by the owner stay, and so does one they blanked ("" hides a title).
  const replaceable = (key: StarterWord) =>
    inv[key] === undefined || inv[key] === null || inv[key] === before[key] || GENERIC_WORDS[key].includes(inv[key] ?? null);
  // A verse and its reference go together: never one's words with the other's.
  const verseIsTheirs = !replaceable("verseText") || !replaceable("verseRef");
  return Object.fromEntries(
    STARTER_WORDS.filter((key) => (key in after || key in before) && replaceable(key) && !(verseIsTheirs && key.startsWith("verse")))
      .map((key) => [key, after[key] ?? generic(key)]),
  );
}

/** The look and options a template turns on. */
function templateSetup(templateId: string): Partial<Invitation> {
  return { templateId, ...setupFields(templateId) };
}

/**
 * Everything a new invitation starts with on a template: its look and
 * options, words that suit it and a programme to adjust, and (whatever the
 * template) the easier reading older invitations don't have. The public demos
 * start from this too, so a demo never shows what picking its template
 * wouldn't give.
 */
export function templateStart(templateId: string, type?: string | null): Partial<Invitation> {
  const { starter } = getTemplate(templateId);
  return { ...templateSetup(templateId), easyReading: true, ...starterWords(templateId, type), ...starter?.fresh };
}

/**
 * The fields to save when an invitation changes template: the new one's
 * setup and words, and back to the default whatever the old one had set and
 * the owner hasn't changed since. What the owner wrote, their photos, colours,
 * programme and which sections show aren't touched.
 */
export function switchTemplate(inv: Partial<Invitation>, templateId: string): Partial<Invitation> {
  const undone = Object.fromEntries(
    Object.entries(setupFields(inv.templateId || "onyx"))
      .filter(([key, value]) => inv[key as keyof SetupFields] === value)
      .map(([key]) => [key, DEFAULTS[key as keyof SetupFields]]),
  );
  // The crowned cover only goes with the templates that have it.
  const cover = inv.splashStyle === "regal" ? { splashStyle: DEFAULTS.splashStyle } : {};
  return { ...undone, ...cover, ...templateSetup(templateId), ...switchedWords(inv, templateId) };
}
