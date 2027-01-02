/**
 * Draws the two phone screens each template card shows (/templates, /demos):
 * public/demo-art/ecras/{slug}-1.webp and -2.webp. Run it after changing a
 * demo or its template's look, against a running app:
 *   node scripts/demo-screens.mjs [http://localhost:3000] [slug ...]
 */
import { createRequire } from "node:module";
import sharp from "sharp";

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? "@playwright/test");
const [base = "http://localhost:3000", ...only] = process.argv.slice(2);

// "cover" = before opening, "top" = the opening screen, else the section to
// scroll to and how far past its top. No countdowns (the calendar's is hidden): the number would go stale.
const SCREENS = {
  "demo-mpingo": ["cover", ["#gallery", 0]],
  "demo-marfim": ["cover", ["#hero", 0]],
  "demo-revista": ["top", ["#rsvp", 140]],
  "demo-portas-do-jardim": ["cover", ["#program", 0]],
  "demo-album": ["cover", ["#gallery", 130]],
  "demo-vitana-casamentos": ["cover", ["#program", 0]],
  "demo-princesa": ["top", ["#gallery", 0]],
  "demo-princesa-de-deus": ["top", ["#program", 0]],
  "demo-noite-de-festa": ["top", ["#program", 0]],
  "demo-livro-de-historias": ["cover", ["#gallery", 0]],
  "demo-vitana-aniversarios": ["cover", ["#program", 0]],
  "demo-otaku": ["cover", ["#program", 0]],
  "demo-safari": ["cover", ["#program", 0]],
  "demo-nossa-capulana": ["cover", ["#program", 0]],
  "demo-disco-de-ouro": ["cover", ["#program", 0]],
  "demo-boneca": ["cover", ["#program", 0]],
  "demo-futebol": ["cover", ["#program", 0]],
};

const browser = await chromium.launch({ proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: "localhost" } : undefined });
const slugs = Object.keys(SCREENS).filter((slug) => !only.length || only.includes(slug));

async function draw(slug) {
  const context = await browser.newContext({ viewport: { width: 375, height: 700 }, isMobile: true, hasTouch: true, colorScheme: "light", ignoreHTTPSErrors: true });
  const page = await context.newPage();
  await page.goto(`${base}/${slug}`, { waitUntil: "load", timeout: 60000 });
  await page.addStyleTag({ content: "nextjs-portal, .invite-nav, .music-player-wrap, .invite-theme-toggle, .demo-template-cta, [data-testid=calendar-date] > [style*=dashed]:last-child { display: none !important } ::-webkit-scrollbar { display: none }" });
  const shoot = async (n) => sharp(await page.screenshot()).webp({ quality: 78 }).toFile(`public/demo-art/ecras/${slug}-${n}.webp`);
  const [first, second] = SCREENS[slug];
  await page.waitForTimeout(2500);
  if (first === "cover") await shoot(1);
  await page.locator(".splash-open-btn").first().click({ force: true });
  await page.mouse.move(0, 0); // so nothing scrolls under it and looks hovered
  await page.waitForTimeout(8000);
  if (first === "top") await shoot(1);
  await page.evaluate(([selector, past]) => {
    const el = document.querySelector(selector);
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + past, behavior: "instant" });
  }, second);
  await page.waitForTimeout(2500);
  await shoot(2);
  await context.close();
}

await Promise.all(slugs.map((slug) => draw(slug).catch((error) => { console.error(slug, error.message); process.exitCode = 1; })));
await browser.close();
