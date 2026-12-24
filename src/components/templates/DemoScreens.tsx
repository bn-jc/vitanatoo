import type { Template } from "@/lib/templates";

/** A demo's two screens (public/demo-art/ecras), drawn by `node scripts/demo-screens.mjs`:
 * its cover or opening, then what sets its template apart. */
export const demoScreens = (slug: string) => [1, 2].map((n) => `/demo-art/ecras/${slug}-${n}.webp`);

/** What a template's card shows: the real invitation, not a drawing of it. Decorative: the card's own text names it. */
export default function DemoScreens({ slug, template: t }: { slug: string; template: Template }) {
  return (
    <span className="demo-screens" style={{ background: t.category === "Dark" ? t.colors.card : t.colors.accent ?? t.colors.bg }}>
      {demoScreens(slug).map((src) => (
        <img key={src} src={src} alt="" width={375} height={700} loading="lazy" decoding="async" />
      ))}
    </span>
  );
}
