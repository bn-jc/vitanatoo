import { test, expect, type Browser, type Frame, type Page } from "@playwright/test";
import { DEMO_INVITATIONS } from "@/lib/demo-invitations";
import { E2E_OWNER } from "./owner";

// Nothing on a phone should be wider than the screen. Checks every guest
// invitation page (all demos, which cover every template and gallery style,
// plus a real invitation in each layout) and every dashboard page.

const WIDTHS = [320, 375];
const LAYOUTS = ["classic", "editorial", "card"];
// Long, unbroken names are what usually push a row past the screen edge.
const LONG_NAME = "Maria Fernanda Albuquerque dos Santos Machava";

type Overflow = { page: number; clipped: string[]; hidden: string[] };

// Three kinds of overflow: the page itself scrolling sideways; text or
// controls cut off at the screen edge; and anything (photos included) that a
// page-wide box hides past its right edge. Invitations hide horizontal
// overflow on their root (InviteClient), so there only the last two show.
// Content hanging off the left edge isn't counted by scrollWidth, which is
// how the splash's intentionally oversized background photo stays out.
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
async function expectNoOverflow(page: Page) {
  await expect.poll(() => findOverflow(page), {
    message: `sideways overflow on ${page.url()} at ${page.viewportSize()?.width}px`,
    timeout: 5_000,
  }).toEqual({ page: 0, clipped: [], hidden: [] });
}

// Demo photos live on R2 and Unsplash. Answer those requests with placeholder
// photos, in the browser, so galleries render with real shapes without the
// network (and the lightbox has something to open).
const PHOTO_HOSTS = /^https:\/\/(pub-[a-z0-9]+\.r2\.dev|images\.unsplash\.com)\//;
const PHOTO_SHAPES = [[1200, 800], [800, 1200], [1000, 1000]];
function placeholderPhoto(url: string) {
  const [w, h] = PHOTO_SHAPES[[...url].reduce((a, ch) => a + ch.charCodeAt(0), 0) % PHOTO_SHAPES.length];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#b9a58a"/></svg>`;
}

async function phonePage(browser: Browser, width: number, storageState?: string) {
  const context = await browser.newContext({ viewport: { width, height: 740 }, isMobile: true, hasTouch: true, storageState });
  await context.route(PHOTO_HOSTS, route => route.fulfill({ contentType: "image/svg+xml", body: placeholderPhoto(route.request().url()) }));
  return context.newPage();
}

// Opens the invitation past its splash, then scrolls to the end so sections
// that animate in on scroll are actually rendered.
async function openInvitation(page: Page) {
  // The splash locks page scroll until the guest opens it (InviteClient).
  const locked = () => page.evaluate(() => document.body.style.overflow === "hidden");
  if (await locked()) {
    // An "Abrir Convite" / "Quebrar o Selo" button, or the unlabelled wax seal on the envelope.
    // Picked from the page's own DOM so Next's dev-tools button never matches.
    await page.evaluate(() => {
      const buttons = [...document.querySelectorAll("button")].filter(b => b.getBoundingClientRect().height > 0);
      (buttons.find(b => /abrir|open|selo/i.test(b.innerText)) ?? buttons[0])?.click();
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
// once it's done, aborting that first navigation. It also reloads a page
// about 1.5s after it loads, even when already compiled, which would put an
// opened invitation back on its splash mid-test. So a visit ends only once
// the page has gone 2s without navigating.
async function visit(page: Page, path: string) {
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
  await checkLightbox(page);
}

// Taps the first gallery photo, then checks the lightbox fits, steps to the
// next photo and closes.
// Opens the first gallery photo's lightbox, checks it fits and works: the
// next arrow (tappable, nothing on top), a sideways swipe, the close button;
// then opens it again from the keyboard and closes it with Escape.
async function checkLightbox(page: Page) {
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

test.describe("demo invitations", () => {
  // The dev server compiles the invitation page on its first visit, which
  // can briefly disrupt that page; get it out of the way before measuring.
  test.beforeAll(async ({ browser }) => {
    const page = await phonePage(browser, 375);
    await visit(page, "/demo");
    await page.context().close();
  });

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
  let guestId = "";
  let tableId = "";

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

    // Guest groups, one with a long name: shown as filter pills and as a
    // chip next to the guest's name, and as choices on the door list.
    const groupIds: string[] = [];
    for (const name of ["Família e Amigos Próximos da Noiva Desde a Infância", "Trabalho"]) {
      const group = await api.post("/api/groups", { data: { invitationId, name } });
      expect(group.ok(), `add group ${name}`).toBe(true);
      groupIds.push((await group.json()).id);
    }

    for (const [i, name] of [LONG_NAME, "Ana", "Família Cossa Tembe Nhantumbo"].entries()) {
      const guest = await api.post("/api/guests", {
        // The last guest stays ungrouped, so "Sem grupo" shows up too.
        data: { invitationId, name, phone: `84100000${i}`, count: 2, groupId: groupIds[i] ?? null },
      });
      expect(guest.ok(), `add guest ${name}`).toBe(true);
      const { id, slug } = await guest.json();
      if (i === 0) {
        guestSlug = slug;
        guestId = id;
        // As the guest (no session), so the dashboard shows a response:
        // "Confirmado" is wider than "Pendente" in the guest list.
        const anonymous = await playwright.request.newContext({ baseURL });
        expect((await anonymous.put(`/api/guests/${id}`, { data: { status: "CONFIRMED" } })).ok()).toBe(true);
        await anonymous.dispose();
      }
    }

    // A long table name, for the printable table cards.
    const table = await api.post("/api/tables", {
      data: { invitationId, name: "Mesa dos Padrinhos e Madrinhas de Casamento", capacity: 10 },
    });
    expect(table.ok(), "add a table").toBe(true);
    tableId = (await table.json()).id;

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

  // Every optional extra switched on, with long text: the wax-seal cover,
  // the calendar date, the verse, the program timeline with directions, the
  // couple's note, and the seat map in the guest's table modal.
  test("guest page with every extra switched on", async ({ browser, playwright, baseURL }) => {
    const api = await playwright.request.newContext({ baseURL, storageState: auth });
    expect((await api.put(`/api/guests/${guestId}`, { data: { tableId } })).ok(), "seat the guest").toBe(true);
    const extras = await api.put(`/api/invitations/${invitationId}`, {
      data: {
        layout: "classic",
        splashStyle: "seal",
        dateStyle: "calendar",
        programStyle: "timeline",
        verseText: "O amor é paciente, é bondoso; tudo crê, tudo espera, tudo suporta.",
        verseRef: "1 Coríntios 13:4-7",
        coupleNote: "Mal podemos esperar para celebrar convosco este dia tão especial. Obrigado por fazerem parte da nossa história!",
        showProgram: true,
        programItems: [
          { id: "1", time: "09:00", title: "Cerimónia Civil na Conservatória do Registo Civil", location: "Conservatória do Registo Civil da Cidade de Maputo", directions: "Na Avenida Acordos de Lusaka, ao lado do mercado e da paragem dos chapas" },
          { id: "2", time: "15:00", title: "Copo d'Água", location: "Salão de Festas", directions: "Entrada pela rua lateral" },
        ],
        showSeating: true,
        seatingRevealDate: null,
        showSeatMap: true,
      },
    });
    expect(extras.ok(), `switch every extra on: ${await extras.text()}`).toBe(true);
    await api.dispose();

    for (const width of WIDTHS) {
      await test.step(`at ${width}px`, async () => {
        const page = await phonePage(browser, width);
        await visit(page, `/${eventSlug}/${guestSlug}`);
        await expect(page.getByTestId("seal-cover")).toBeVisible();
        await checkInvitation(page, `/${eventSlug}/${guestSlug}`);
        await expect(page.getByTestId("calendar-date")).toBeVisible();
        await expect(page.getByTestId("program-timeline")).toBeVisible();
        await page.getByRole("button", { name: "A Minha Mesa" }).click();
        await expect(page.getByTestId("seat-map")).toBeVisible();
        await expect(page.locator('[data-seat="mine"]')).toHaveCount(2);
        await expectNoOverflow(page);
        await page.context().close();
      });
    }
  });

  // Portrait photos everywhere a box crops them (story, couple, gallery):
  // without a focus point each must keep the top in view (centre 25%), not
  // be centred, which cut off heads when the box is wider than the photo.
  test("cropped photos keep their top in view", async ({ browser, playwright, baseURL }) => {
    // These URLs come back as 800×1200 placeholders (see placeholderPhoto).
    const tall = [1, 4, 7, 10, 13].map(i => `https://pub-e2e.r2.dev/crop/tall-${i}.jpg`);
    const api = await playwright.request.newContext({ baseURL, storageState: auth });
    const photos = await api.put(`/api/invitations/${invitationId}`, {
      data: {
        showStory: true,
        storyContent: "Conhecemo-nos na faculdade.",
        storyImage: tall[0],
        brideImage: tall[1],
        groomImage: tall[2],
        showGallery: true,
        galleryLayout: "grid",
        galleryImages: tall.slice(3).map(url => ({ url })),
      },
    });
    expect(photos.ok(), `add the photos: ${await photos.text()}`).toBe(true);
    await api.dispose();

    for (const width of [...WIDTHS, 768]) {
      await test.step(`at ${width}px`, async () => {
        const page = await phonePage(browser, width);
        await visit(page, `/${eventSlug}/${guestSlug}`);
        await openInvitation(page);
        // How much of each cropped photo's height its box cuts off the top.
        const cuts = await page.evaluate(() => [...document.querySelectorAll<HTMLImageElement>("img")]
          .filter(img => img.src.includes("/crop/") && img.naturalWidth > 0)
          .map(img => {
            const cs = getComputedStyle(img);
            const box = img.getBoundingClientRect();
            if (cs.objectFit !== "cover" || cs.transform !== "none" || box.width === 0) return null;
            const scale = Math.max(box.width / img.naturalWidth, box.height / img.naturalHeight);
            const shown = img.naturalHeight * scale;
            const y = parseFloat(cs.objectPosition.split(" ")[1] ?? "50") / 100;
            return { photo: img.src.split("/").pop(), topCut: Math.round(((shown - box.height) * y / shown) * 100) };
          })
          .filter(Boolean));
        expect(cuts.length, "the story, couple and gallery photos are on the page").toBeGreaterThanOrEqual(5);
        for (const cut of cuts) expect(cut!.topCut, `${cut!.photo} loses its top at ${width}px`).toBeLessThanOrEqual(15);
        await page.context().close();
      });
    }
  });

  test("dashboard pages", async ({ browser }) => {
    const pages = [
      "/dashboard",
      "/dashboard/new",
      "/dashboard/profile",
      `/dashboard/${invitationId}`,
      `/dashboard/${invitationId}/guests`,
      `/dashboard/${invitationId}/guests/print`,
      `/dashboard/${invitationId}/guests/print-tables`,
      `/dashboard/${invitationId}/messages`,
      `/dashboard/${invitationId}/settings`,
      `/dashboard/${invitationId}/settings/media`,
      `/dashboard/${invitationId}/settings/sections`,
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
