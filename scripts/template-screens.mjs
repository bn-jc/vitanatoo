/**
 * The two phone screens of the birthday templates that have no demo, for the
 * onboarding's picker: public/demo-art/ecras/{template id}-1.webp and -2.webp
 * (the others are their demo's: scripts/demo-screens.mjs). Run it after
 * changing one's look, against a running couple's instance with a throwaway
 * database, as its owner; it creates a draft invitation for each:
 *   OWNER_PHONE=… OWNER_PASSWORD=… npx tsx scripts/template-screens.mjs [http://localhost:3000]
 */
import { createRequire } from "node:module";
import sharp from "sharp";
import { birthdayInvitationDefaults } from "../src/lib/invitation-types";
import { invitePreviewPath } from "../src/lib/preview-link";

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? "@playwright/test");
const [base = "http://localhost:3000"] = process.argv.slice(2);
const WHO = {
  "principe-de-deus": { honoreeName: "Kelvin", honoreePronoun: "ele", honoreeAge: 5, hostsLine: "Os pais do Kelvin" },
  "noite-lilas": { honoreeName: "Naíma", honoreePronoun: "ela", honoreeAge: 30 },
  "festa": { honoreeName: "Weza", honoreePronoun: "ela", honoreeAge: 4 },
};

const browser = await chromium.launch();
const context = await browser.newContext({ baseURL: base });
const login = await context.request.post("/api/auth/login", { data: { phone: process.env.OWNER_PHONE, password: process.env.OWNER_PASSWORD } });
if (!login.ok()) throw new Error(await login.text());

// Seen as a guest: the owner gets a button back to their dashboard.
const guest = await browser.newContext({ baseURL: base, viewport: { width: 375, height: 700 }, isMobile: true, hasTouch: true, colorScheme: "light" });
await Promise.all(Object.entries(WHO).map(async ([templateId, who]) => {
  const data = { ...birthdayInvitationDefaults({ ...who, templateId }), eventDate: "2027-08-14T14:00:00.000Z", status: "DRAFT" };
  const page = await guest.newPage();
  await page.goto(invitePreviewPath(await (await context.request.post("/api/invitations", { data })).json()), { waitUntil: "load" });
  await page.addStyleTag({ content: "nextjs-portal, .invite-nav, .music-player-wrap, .invite-theme-toggle { display: none !important } ::-webkit-scrollbar { display: none }" });
  const shoot = async (n) => sharp(await page.screenshot()).webp({ quality: 78 }).toFile(`public/demo-art/ecras/${templateId}-${n}.webp`);
  await page.waitForTimeout(3000);
  await shoot(2); // the cover
  await page.locator(".splash-open-btn").first().click({ force: true });
  await page.waitForTimeout(8000);
  await shoot(1); // the opening screen, which the picker's small tile shows
  await page.close();
}));
await browser.close();
