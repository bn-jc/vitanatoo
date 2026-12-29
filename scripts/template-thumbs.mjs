/**
 * The onboarding picker's small pictures, one per offered template:
 * public/demo-art/ecras/modelo-{template id}.webp, and modelo-{template id}-bodas.webp for a wedding
 * anniversary. The cover (or, for the
 * ones in OPENED, the first screen) of a new invitation, with "Nome" where the
 * names go and no date. Run it after adding a template or changing its look, against a
 * running app; nothing is saved there:
 *   npx tsx scripts/template-thumbs.mjs [http://localhost:3000] [template id ...]
 */
import { createRequire } from "node:module";
import sharp from "sharp";
import { newInvitationDefaults } from "../src/lib/invitations";
import { newInvitation } from "../src/lib/new-invitation";
import { templatesFor } from "../src/lib/templates";

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? "@playwright/test");
const [base = "http://localhost:3000", ...only] = process.argv.slice(2);
// Their cover is plain, or hides the names: what sets them apart is the first screen.
const OPENED = ["revista", "noite-de-festa"];

const browser = await chromium.launch();
async function draw(type, id) {
  const page = await browser.newPage({ viewport: { width: 375, height: 700 }, isMobile: true, hasTouch: true, colorScheme: "light" });
  const data = newInvitation({ type, brideName: "Nome", groomName: "Nome", honoreeName: "Nome", honoreePronoun: "ela", honoreeAge: "", eventDate: "2077-08-14" }, id);
  const stored = JSON.stringify({ ...newInvitationDefaults(data), ...data, id: "preview", slug: "preview" });
  await page.addInitScript((s) => sessionStorage.setItem("vitana.newInvitationPreview", s), stored);
  await page.goto(`${base}/onboarding/preview`, { waitUntil: "load" });
  await page.addStyleTag({ content: "nextjs-portal, .invite-nav, .music-player-wrap, .invite-theme-toggle { display: none !important }" });
  await page.waitForTimeout(3000);
  if (OPENED.includes(id)) {
    await page.locator(".splash-open-btn").first().click({ force: true });
    await page.waitForTimeout(8000);
  }
  const nameEnds = await page.evaluate(() => {
    let end = 0;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const el = walker.currentNode.parentElement;
      if (/2077/.test(walker.currentNode.data)) el.style.visibility = "hidden";
      const { bottom } = el.getBoundingClientRect();
      if (/^\s*(& )?Nome/.test(walker.currentNode.data) && bottom < 700) end = Math.max(end, bottom);
    }
    return end;
  });
  // The middle of the screen, or lower to have the names in it.
  const top = Math.round(Math.min(325, Math.max(146, nameEnds - 350)));
  await sharp(await page.screenshot()).extract({ left: 0, top, width: 375, height: 375 }).resize(330).webp({ quality: 80 }).toFile(`public/demo-art/ecras/modelo-${id}${type === "anniversary" ? "-bodas" : ""}.webp`);
  await page.close();
}

const all = ["wedding", "birthday", "anniversary"].flatMap((type) => templatesFor(type).map((t) => [type, t.id])).filter(([, id]) => !only.length || only.includes(id));
await Promise.all(all.map(([type, id]) => draw(type, id)));
await browser.close();
