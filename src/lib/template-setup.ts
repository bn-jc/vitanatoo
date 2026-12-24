import type { Invitation } from "./invitation-model";
import { getTemplate } from "./templates";

/** Everything a template may set on the invitation that picks it. */
type SetupFields = Pick<
  Invitation,
  "splashStyle" | "splashReveal" | "galleryLayout" | "programStyle" | "dateStyle" | "photoShape" | "borderStyle" | "specialEffect" | "layout" | "decoration"
>;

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
};

/**
 * What a template built around features (Template.setup) turns on, with its
 * own photo shape, border and effect: the invitation stores its own of those
 * from the start, so without this the template's would never show. An older
 * template sets only its cover, if it has one of its own (regal).
 */
function setupFields(templateId: string): Partial<SetupFields> {
  const { setup, styles } = getTemplate(templateId);
  if (!setup) return styles.splash ? { splashStyle: styles.splash } : {};
  return {
    ...DEFAULTS,
    ...setup,
    photoShape: styles.photoShape,
    borderStyle: styles.borderStyle,
    specialEffect: styles.specialEffect ?? "none",
  };
}

/** The fields a new invitation starts with on a template. */
export function templateSetup(templateId: string): Partial<Invitation> {
  return { templateId, ...setupFields(templateId) };
}

/**
 * The fields to save when an invitation changes template: the new one's
 * setup, and back to the default whatever the old one had set and the owner
 * hasn't changed since. Texts, photos, colours and the rest aren't touched.
 */
export function switchTemplate(inv: Partial<Invitation>, templateId: string): Partial<Invitation> {
  const undone = Object.fromEntries(
    Object.entries(setupFields(inv.templateId || "onyx"))
      .filter(([key, value]) => inv[key as keyof SetupFields] === value)
      .map(([key]) => [key, DEFAULTS[key as keyof SetupFields]]),
  );
  // The crowned cover only goes with the templates that have it.
  const cover = inv.splashStyle === "regal" ? { splashStyle: DEFAULTS.splashStyle } : {};
  return { ...undone, ...cover, ...templateSetup(templateId) };
}
