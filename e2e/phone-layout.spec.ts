import { test, expect, type Browser, type Page } from "@playwright/test";
import { DEMO_INVITATIONS } from "@/lib/invitations";
import { E2E_OWNER } from "./owner";

// Nothing on a phone should be wider than the screen. Checks every guest
// invitation page (all demos, which cover every template and gallery style,
// plus a real invitation in each layout) and every dashboard page.

const WIDTHS = [320, 375];
const LAYOUTS = ["classic", "editorial", "card"];
// Long, unbroken names are what usually push a row past the screen edge.
const LONG_NAME = "Maria Fernanda Albuquerque dos Santos Machava";

type Overflow = { page: number; clipped: string[] };

// Two kinds of overflow: the page itself scrolling sideways, and text or
// controls cut off at the screen edge. Invitations hide horizontal overflow
// on their root (InviteClient), so there the second kind is the only sign.
// Images aren't checked: cropped, full-bleed backgrounds are intentional.
function findOverflow(page: Page): Promise<Overflow> {
  return page.evaluate(() => {
    // Not innerWidth: a phone zooms out to fit a page that's too wide, and
    // innerWidth grows with it. clientWidth stays at the device width.
    const vw = document.documentElement.clientWidth;
    const outside = (b: DOMRect) => b.width > 0 && (b.right > vw + 1 || b.left < -1);
    const shown = (el: Element) => {
      for (let q: Element | null = el; q && q !== document.body; q = q.parentElement) {
        const cs = getComputedStyle(q);
        if (cs.display === "none" || cs.visibility === "hidden" || cs.opacity === "0") return false;
      }
      return true;
    };
    // Scrollers (tab bars, carousels) and boxes narrower than the page that
    // clip their own content are cutting it off on purpose.
    const clippedOnPurpose = (el: Element) => {
      for (let q = el.parentElement; q && q !== document.body; q = q.parentElement) {
        const cs = getComputedStyle(q);
        if (/auto|scroll/.test(cs.overflowX)) return true;
        if (/hidden|clip/.test(cs.overflowX) && q.getBoundingClientRect().width < vw - 1) return true;
      }
      return false;
    };
    const describe = (el: Element, text: string) =>
      `<${el.tagName.toLowerCase()}> "${text.trim().slice(0, 40)}"`;

    const clipped: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement;
      if (!el || !n.textContent?.trim() || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(el.tagName)) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      if (outside(range.getBoundingClientRect()) && shown(el) && !clippedOnPurpose(el)) clipped.push(describe(el, n.textContent));
    }
    for (const el of document.querySelectorAll("button, input, select, textarea")) {
      if (outside(el.getBoundingClientRect()) && shown(el) && !clippedOnPurpose(el)) {
        clipped.push(describe(el, (el as HTMLElement).innerText || el.getAttribute("placeholder") || ""));
      }
    }
    return { page: document.documentElement.scrollWidth - vw, clipped: [...new Set(clipped)] };
  });
}

async function expectNoOverflow(page: Page) {
  const overflow = await findOverflow(page);
  expect(overflow, `sideways overflow on ${page.url()} at ${page.viewportSize()?.width}px`).toEqual({ page: 0, clipped: [] });
}

async function phonePage(browser: Browser, width: number, storageState?: string) {
  const context = await browser.newContext({ viewport: { width, height: 740 }, isMobile: true, hasTouch: true, storageState });
  return context.newPage();
}

// Opens the invitation past its splash, then scrolls to the end so sections
// that animate in on scroll are actually rendered.
async function openInvitation(page: Page) {
  // The splash locks page scroll until the guest opens it (InviteClient).
  const locked = () => page.evaluate(() => document.body.style.overflow === "hidden");
  if (await locked()) {
    // An "Abrir Convite" button, or the unlabelled wax seal on the envelope.
    // Picked from the page's own DOM so Next's dev-tools button never matches.
    await page.evaluate(() => {
      const buttons = [...document.querySelectorAll("button")].filter(b => b.getBoundingClientRect().height > 0);
      (buttons.find(b => /abrir|open/i.test(b.innerText)) ?? buttons[0])?.click();
    });
    await expect.poll(locked, { message: "invitation should open", timeout: 15_000 }).toBe(false);
  }
  await page.waitForTimeout(1000);
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += 600) {
    await page.evaluate(top => window.scrollTo(0, top), y);
    await page.waitForTimeout(100);
  }
  await page.waitForTimeout(1000);
}

// The dev server compiles a route on its first visit and can reload the page
// once it's done, aborting that first navigation.
async function visit(page: Page, path: string) {
  try {
    await page.goto(path, { waitUntil: "networkidle" });
  } catch {
    await page.goto(path, { waitUntil: "networkidle" });
  }
}

async function checkInvitation(page: Page, path: string) {
  await visit(page, path);
  await expectNoOverflow(page); // the splash
  await openInvitation(page);
  await expectNoOverflow(page);
  const rsvp = page.getByRole("button", { name: /confirmar presença/i }).first();
  if (await rsvp.isVisible()) {
    await rsvp.click();
    await page.waitForTimeout(1000);
    await expectNoOverflow(page);
  }
}

test.describe("demo invitations", () => {
  for (const slug of Object.keys(DEMO_INVITATIONS)) {
    for (const width of WIDTHS) {
      test(`/${slug} at ${width}px`, async ({ browser }) => {
        const page = await phonePage(browser, width);
        await checkInvitation(page, `/${slug}`);
        await page.context().close();
      });
    }
  }
});

test.describe("owner's invitation", () => {
  // The owner's session cookie, shared by the browser pages below.
  const auth = "test-results/e2e-owner.json";
  let invitationId = "";
  let eventSlug = "";
  let guestSlug = "";

  test.beforeAll(async ({ playwright, baseURL }) => {
    const api = await playwright.request.newContext({ baseURL });
    // db.ts creates the owner when it's first loaded, without awaiting it; in
    // dev that's the login request itself, so the first attempt can race it.
    let login = await api.post("/api/auth/login", { data: E2E_OWNER });
    for (let attempt = 0; !login.ok() && attempt < 20; attempt++) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      login = await api.post("/api/auth/login", { data: E2E_OWNER });
    }
    expect(login.ok(), `log in as the e2e owner: ${await login.text()}`).toBe(true);

    const nextYear = new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 1);
    const created = await api.post("/api/invitations", {
      data: {
        title: "Casamento de Teste Com Um Título Bastante Comprido",
        brideName: "Maria Fernanda Albuquerque",
        groomName: "João Carlos Mondlane Machava",
        eventDate: nextYear.toISOString(),
        location: "Salão de Festas Polana Serena, Avenida Julius Nyerere, Maputo",
        status: "PUBLISHED",
      },
    });
    expect(created.ok(), "create the test invitation").toBe(true);
    ({ id: invitationId, slug: eventSlug } = await created.json());

    for (const [i, name] of [LONG_NAME, "Ana", "Família Cossa Tembe Nhantumbo"].entries()) {
      const guest = await api.post("/api/guests", {
        data: { invitationId, name, phone: `84100000${i}`, count: 2 },
      });
      expect(guest.ok(), `add guest ${name}`).toBe(true);
      const { id, slug } = await guest.json();
      if (i === 0) {
        guestSlug = slug;
        // As the guest (no session), so the dashboard shows a response:
        // "Confirmado" is wider than "Pendente" in the guest list.
        const anonymous = await playwright.request.newContext({ baseURL });
        expect((await anonymous.put(`/api/guests/${id}`, { data: { status: "CONFIRMED", count: 2 } })).ok()).toBe(true);
        await anonymous.dispose();
      }
    }

    await api.storageState({ path: auth });
    await api.dispose();
  });

  test("guest page in every layout", async ({ browser, playwright, baseURL }) => {
    const api = await playwright.request.newContext({ baseURL, storageState: auth });
    for (const layout of LAYOUTS) {
      expect((await api.put(`/api/invitations/${invitationId}`, { data: { layout } })).ok()).toBe(true);
      for (const width of WIDTHS) {
        await test.step(`${layout} at ${width}px`, async () => {
          const page = await phonePage(browser, width);
          await checkInvitation(page, `/${eventSlug}/${guestSlug}`);
          await page.context().close();
        });
      }
    }
  });

  test("dashboard pages", async ({ browser }) => {
    const pages = [
      "/dashboard",
      "/dashboard/new",
      "/dashboard/profile",
      `/dashboard/${invitationId}`,
      `/dashboard/${invitationId}/guests`,
      `/dashboard/${invitationId}/messages`,
      `/dashboard/${invitationId}/settings`,
      `/dashboard/${invitationId}/settings/media`,
      `/dashboard/${invitationId}/settings/sections`,
      `/dashboard/${invitationId}/settings/texts`,
      `/dashboard/${invitationId}/settings/registry`,
      `/dashboard/${invitationId}/settings/advanced`,
    ];
    for (const width of WIDTHS) {
      for (const path of pages) {
        await test.step(`${path} at ${width}px`, async () => {
          const page = await phonePage(browser, width, auth);
          await visit(page, path);
          await page.waitForTimeout(1500);
          // Not bounced to /login or elsewhere: that page would be checked instead.
          expect(new URL(page.url()).pathname).toBe(path);
          await expectNoOverflow(page);
          await page.context().close();
        });
      }
    }
  });
});
