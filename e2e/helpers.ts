import { expect, type Browser, type Frame, type Page } from "@playwright/test";

// Shared by the e2e specs (demos.spec.ts, owner-invitation.spec.ts): nothing
// on a phone should be wider than the screen. They check every guest
// invitation page (all demos, which cover every template and gallery style,
// plus a real invitation in each layout) and every dashboard page.

export const WIDTHS = [320, 375];
export const LAYOUTS = ["classic", "editorial", "card", "magazine", "thread"];
// Long, unbroken names are what usually push a row past the screen edge.
export const LONG_NAME = "Maria Fernanda Albuquerque dos Santos Machava";

export type Overflow = { page: number; clipped: string[]; hidden: string[] };

// Three kinds of overflow: the page itself scrolling sideways; text or
// controls cut off at the screen edge; and anything (photos included) that a
// page-wide box hides past its right edge. Invitations hide horizontal
// overflow on their root (InviteClient), so there only the last two show.
// Content hanging off the left edge isn't counted by scrollWidth, which is
// how the splash's intentionally oversized background photo stays out.
// Null while the page has no document to measure (caught mid-reload).
export function findOverflow(page: Page): Promise<Overflow | null> {
  return page.evaluate(() => {
    if (!document.documentElement || !document.body) return null;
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
    // clip their own content are cutting it off on purpose, including the
    // element itself (one line of text ending in an ellipsis).
    const clippedOnPurpose = (el: Element) => {
      for (let q: Element | null = el; q && q !== document.body; q = q.parentElement) {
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

    const hidden: string[] = [];
    for (const box of document.querySelectorAll("body *")) {
      const cs = getComputedStyle(box);
      if (!/hidden|clip/.test(cs.overflowX) || box.clientWidth < vw - 1 || !shown(box)) continue;
      const over = box.scrollWidth - box.clientWidth;
      if (over <= 1) continue;
      // Content only: photos, video and text. Decoration (falling petals,
      // glows, the splash's oversized zooming background) bleeds on purpose.
      const right = box.getBoundingClientRect().right;
      const ownText = (el: Element) => [...el.childNodes].some(c => c.nodeType === Node.TEXT_NODE && c.textContent!.trim());
      const culprits = [...box.querySelectorAll("*")].filter(el =>
        (/^(IMG|VIDEO)$/.test(el.tagName) || ownText(el)) &&
        el.getBoundingClientRect().right > right + 1 && shown(el) && !clippedOnPurpose(el));
      if (culprits.length) hidden.push(`${over}px hidden: ${culprits.slice(0, 2).map(el => describe(el, el.getAttribute("alt") || el.textContent || "")).join(", ")}`);
    }
    return { page: document.documentElement.scrollWidth - vw, clipped: [...new Set(clipped)], hidden };
  });
}

// Retried for a few seconds: entrance animations (a splash sliding in) are
// briefly off-screen by design. Anything still off-screen then fails.
export async function expectNoOverflow(page: Page) {
  // The dev server can reload a page just after compiling it (see visit());
  // a check caught mid-reload, whether the page went away under it or had no
  // document yet, is retried rather than failing the test.
  const reloading = { page: -1, clipped: ["(page reloaded, checking again)"], hidden: [] };
  for (let attempt = 0; ; attempt++) {
    let midReload = false;
    const check = () => findOverflow(page).then(
      (found) => {
        midReload = !found;
        return found ?? reloading;
      },
      async (error: Error) => {
        if (!/Execution context was destroyed|navigation/i.test(error.message)) throw error;
        midReload = true;
        await page.waitForLoadState("networkidle");
        return reloading;
      },
    );
    try {
      await expect.poll(check, {
        message: `sideways overflow on ${page.url()} at ${page.viewportSize()?.width}px`,
        timeout: 5_000,
      }).toEqual({ page: 0, clipped: [], hidden: [] });
      return;
    } catch (error) {
      // A slow reload can outlast those seconds with nothing measured yet:
      // wait it out and start them again. A page that was measured fails here.
      if (!midReload || attempt >= MAX_RELOADS) throw error;
      await page.waitForLoadState("networkidle");
    }
  }
}

// Demo photos live on R2 and Unsplash. Answer those requests with placeholder
// photos, in the browser, so galleries render with real shapes without the
// network (and the lightbox has something to open).
export const PHOTO_HOSTS = /^https:\/\/(pub-[a-z0-9]+\.r2\.dev|images\.unsplash\.com)\//;
export const PHOTO_SHAPES = [[1200, 800], [800, 1200], [1000, 1000]];
export function placeholderPhoto(url: string) {
  const [w, h] = PHOTO_SHAPES[[...url].reduce((a, ch) => a + ch.charCodeAt(0), 0) % PHOTO_SHAPES.length];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#b9a58a"/></svg>`;
}

export async function phonePage(browser: Browser, width: number, storageState?: string) {
  const context = await browser.newContext({ viewport: { width, height: 740 }, isMobile: true, hasTouch: true, storageState });
  await context.route(PHOTO_HOSTS, route => route.fulfill({ contentType: "image/svg+xml", body: placeholderPhoto(route.request().url()) }));
  return context.newPage();
}

// How many times a check starts over because the dev server reloaded the page.
// Each other worker's first visit to a route can cause one.
const MAX_RELOADS = 5;

// openInvitation() marks the page it opened; a reload loses the mark. So a
// cover that's back without a reload is the app's own bug, never excused.
type MarkedWindow = Window & { __e2eOpened?: boolean };
const reloadedSinceOpened = (page: Page) =>
  page.evaluate(() => !(window as MarkedWindow).__e2eOpened).catch(() => true);

// Runs steps that a reload by the dev server (see visit()) would undo, such as
// a window opened on the page, again from the start when one did. A failure
// without a reload is the app's own, and thrown.
export async function despiteReloads(page: Page, steps: () => Promise<void>) {
  for (let attempt = 1; ; attempt++) {
    await page.evaluate(() => { (window as MarkedWindow).__e2eOpened = true; }).catch(() => {});
    try {
      return await steps();
    } catch (error) {
      if (attempt >= MAX_RELOADS || !(await reloadedSinceOpened(page))) throw error;
      await page.waitForLoadState("networkidle");
    }
  }
}

// Opens the invitation past its splash, then scrolls to the end so sections
// that animate in on scroll are actually rendered. The dev server can reload
// the page meanwhile (see visit()), putting it back on its splash: then it
// waits for the reload and opens it again.
export async function openInvitation(page: Page) {
  for (let attempt = 1; ; attempt++) {
    try {
      await openInvitationOnce(page);
      // A reload during the scroll above passes unnoticed, cover back and all.
      if (!(await reloadedSinceOpened(page))) return;
      expect(attempt, "the page should stop reloading").toBeLessThan(MAX_RELOADS);
      await page.waitForLoadState("networkidle");
    } catch (error) {
      if (attempt >= MAX_RELOADS || !/Execution context was destroyed|navigation/i.test((error as Error).message)) throw error;
      await page.waitForLoadState("networkidle");
    }
  }
}

async function openInvitationOnce(page: Page) {
  // A page caught mid-reload has no body yet.
  await page.waitForFunction(() => !!document.body);
  // The splash locks page scroll until the guest opens it (InviteClient).
  // A reload can come between any two steps, so there may be no body again:
  // null then, neither locked nor not, and the polls below keep waiting.
  const locked = () => page.evaluate(() => document.body ? document.body.style.overflow === "hidden" : null);
  // The cover is in the server's HTML, but only locks scroll, and only opens,
  // once React has started. An unlocked page with a cover is a slow start,
  // not an open invitation: skipping it tested the gallery under the cover.
  // Nor is a page that has neither yet: just reloaded, it shows a spinner
  // first. So it's open, and marked so in the same step, only once the
  // invitation itself (#hero, sent along with the cover) is there uncovered.
  const opened = async () => {
    await page.waitForFunction(() => !!document.getElementById("hero"), undefined, { timeout: 30_000 });
    return page.evaluate(() => {
      const open = !!document.getElementById("hero") && !document.querySelector(".invite-splash");
      if (open) (window as MarkedWindow).__e2eOpened = true;
      return open;
    });
  };
  // A reload between the tap and the cover going puts it back: tap again.
  for (let taps = 1; !(await opened()); taps++) {
    await expect.poll(locked, { message: "the cover should be ready to open", timeout: 30_000 }).toBe(true);
    // An "Abrir Convite" / "Quebrar o Selo" button, or the unlabelled wax seal on the envelope.
    // Picked from the page's own DOM so Next's dev-tools button never matches.
    await page.evaluate(() => {
      const buttons = [...document.querySelectorAll("button")].filter(b => b.getBoundingClientRect().height > 0);
      (buttons.find(b => /abrir|open|selo/i.test(b.innerText)) ?? buttons[0])?.click();
    });
    await expect.poll(locked, { message: "invitation should open", timeout: 15_000 }).toBe(false);
    expect(taps, "the cover should stay open").toBeLessThan(4);
  }
  await page.waitForTimeout(1000);
  // Mid-reload there's no document to measure either: nothing to scroll then,
  // and openInvitation() sees the reload and starts over.
  const height = await page.evaluate(() => document.documentElement?.scrollHeight ?? 0);
  for (let y = 0; y < height; y += 600) {
    await page.evaluate(top => window.scrollTo(0, top), y);
    await page.waitForTimeout(100);
  }
  await page.waitForTimeout(1000);
}

// The dev server compiles a route on its first visit and can reload the page
// once it's done, aborting that first navigation. It also reloads a page
// about 1.5s after it loads, even when already compiled, which would put an
// opened invitation back on its splash mid-test. So a visit ends only once
// the page has gone 2s without navigating.
export async function visit(page: Page, path: string) {
  let navigations = 0;
  const count = (frame: Frame) => { if (frame === page.mainFrame()) navigations++; };
  page.on("framenavigated", count);
  try {
    await page.goto(path, { waitUntil: "networkidle" });
  } catch {
    await page.goto(path, { waitUntil: "networkidle" });
  }
  for (let quietFor = 0, seen = navigations; quietFor < 2_000; ) {
    await page.waitForTimeout(250);
    if (navigations === seen) { quietFor += 250; continue; }
    seen = navigations;
    quietFor = 0;
    await page.waitForLoadState("networkidle");
  }
  page.off("framenavigated", count);
}

export async function checkInvitation(page: Page, path: string) {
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
  await checkLightbox(page);
}

// Taps the first gallery photo, then checks the lightbox fits, steps to the
// next photo and closes.
// Opens the first gallery photo's lightbox, checks it fits and works: the
// next arrow (tappable, nothing on top), a sideways swipe, the close button;
// then opens it again from the keyboard and closes it with Escape.
//
// The dev server can reload the page while this runs, which puts the opened
// invitation back on its cover, on top of everything (CI failed that way on
// unrelated changes). Then, and only then, it opens the invitation again and
// checks again, up to MAX_RELOADS times in all: a reload says nothing about the
// lightbox, and while another worker compiles a route it can come more than once. Any
// other failure fails the test.
export async function checkLightbox(page: Page) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await checkLightboxOnce(page);
    } catch (error) {
      if (attempt >= MAX_RELOADS || !(await reloadedSinceOpened(page))) throw error;
      await page.waitForLoadState("networkidle");
      await openInvitation(page);
    }
  }
}

async function checkLightboxOnce(page: Page) {
  const photo = page.locator("#gallery [role=button]").first();
  if (!(await photo.count())) return;
  // Dispatched rather than tapped: the stacked ("polaroid") gallery overlaps
  // its photos on purpose, and a real tap waits for one to be uncovered.
  await photo.dispatchEvent("click");
  const lightbox = page.getByRole("dialog", { name: "Galeria de fotos" });
  await expect(lightbox, "tapping a gallery photo opens the lightbox").toBeVisible();
  await expect(lightbox.locator("img")).toHaveJSProperty("complete", true);
  await expectNoOverflow(page);
  const close = lightbox.getByRole("button", { name: "Fechar" });
  const next = lightbox.getByRole("button", { name: "Foto seguinte" });
  const counter = lightbox.getByText(/^\d+ \/ \d+$/);
  const total = Number((await counter.innerText()).split("/")[1]);
  // A guest must be able to tap the arrow: nothing may sit on top of it for
  // more than a moment. If something does, the failure names it.
  await expect.poll(() => next.evaluate(button => {
    const r = button.getBoundingClientRect();
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (!top || button.contains(top)) return "arrow on top";
    const s = top.getAttribute("style") || "";
    return `covered by <${top.tagName.toLowerCase()}> "${(top.textContent || "").trim().slice(0, 40)}" style="${s.slice(0, 100)}"`;
  }), { message: "the next-photo arrow can be tapped", timeout: 5_000 }).toBe("arrow on top");
  await next.click({ timeout: 15_000 });
  if (total > 1) await expect(counter, "the next button moves on").toHaveText(`2 / ${total}`);
  await expectNoOverflow(page);
  // A finger swiping right to left across the photo: on to the next one.
  await lightbox.evaluate(dialog => {
    const at = (x: number) => new Touch({ identifier: 1, target: dialog, clientX: x, clientY: 400 });
    dialog.dispatchEvent(new TouchEvent("touchstart", { bubbles: true, touches: [at(280)], changedTouches: [at(280)] }));
    dialog.dispatchEvent(new TouchEvent("touchend", { bubbles: true, touches: [], changedTouches: [at(60)] }));
  });
  if (total > 2) await expect(counter, "swiping left moves on").toHaveText(`3 / ${total}`);
  await close.click({ timeout: 15_000 });
  await expect(lightbox, "the close button closes it").toBeHidden();

  // Keyboard: the photo opens with Enter, Escape closes, focus comes back.
  await photo.focus();
  await page.keyboard.press("Enter");
  await expect(lightbox, "Enter on a gallery photo opens the lightbox").toBeVisible();
  await expect(close, "focus moves into the lightbox").toBeFocused();
  await page.keyboard.press("Escape");
  await expect(lightbox, "Escape closes it").toBeHidden();
  await expect(photo, "focus returns to the photo").toBeFocused();
}
