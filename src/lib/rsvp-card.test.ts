import { describe, it, expect } from "vitest";
import { makeInvitation } from "@/test/fixtures";
import { toClientInvitation } from "@/lib/db-utils";
import type { ProgramItem } from "@/lib/invitations";
import {
  buildRsvpCardData,
  getCardProgramme,
  isRsvpCardStyle,
  isRsvpCardTheme,
  resolveRsvpCardTheme,
  pickCardPhoto,
  resolveRsvpCardStyle,
  splitMemorial,
} from "./rsvp-card";

function item(time: string, title: string, location = ""): ProgramItem {
  return { id: `${time}-${title}`, time, title, location };
}

function inv(overrides: Record<string, unknown> = {}) {
  return toClientInvitation(makeInvitation(overrides as never));
}

describe("rsvpCardStyle", () => {
  it("accepts the two styles and nothing else", () => {
    expect(["framed", "photo"].every(isRsvpCardStyle)).toBe(true);
    expect(isRsvpCardStyle("full")).toBe(false);
    // The old text-only style: the WhatsApp confirmation always carries the card now.
    expect(isRsvpCardStyle("none")).toBe(false);
    expect(resolveRsvpCardStyle("none")).toBe("framed");
    expect(isRsvpCardStyle(undefined)).toBe(false);
  });

  it("defaults to framed", () => {
    expect(resolveRsvpCardStyle(undefined)).toBe("framed");
    expect(resolveRsvpCardStyle("bogus")).toBe("framed");
    expect(resolveRsvpCardStyle("photo")).toBe("photo");
  });
});

describe("rsvpCardTheme", () => {
  it("accepts light and dark, defaulting to light", () => {
    expect(isRsvpCardTheme("dark")).toBe(true);
    expect(isRsvpCardTheme("sepia")).toBe(false);
    expect(resolveRsvpCardTheme(undefined)).toBe("light");
    expect(resolveRsvpCardTheme("dark")).toBe("dark");
  });
});

describe("getCardProgramme", () => {
  const base = { showProgram: true, location: "Quinta da Malanga" };

  it("shows the invitation's venue when there's no programme", () => {
    expect(getCardProgramme({ ...base, programItems: [] })).toEqual({ kind: "venue", venue: "Quinta da Malanga" });
  });

  it("shows the venue when the programme is hidden, however many places it has", () => {
    const programItems = [item("10:00", "Igreja", "Igreja A"), item("13:00", "Copo", "Salão B")];
    expect(getCardProgramme({ ...base, showProgram: false, programItems })).toEqual({ kind: "venue", venue: "Quinta da Malanga" });
  });

  it("shows the one shared location when every item is in the same place", () => {
    const programItems = [item("10:00", "Cerimónia", "Salões Eyzen"), item("13:00", "Copo de Água", "salões eyzen ")];
    expect(getCardProgramme({ ...base, programItems })).toEqual({ kind: "venue", venue: "Salões Eyzen" });
  });

  it("lays 2–3 items in different places out as columns", () => {
    const programItems = [
      item("9:00", "Cerimónia Religiosa", "Igreja do Nazareno de Bagamoio"),
      item("13:00", "Cerimónia Civil", "Salões de evento Eyzen"),
      item("15:00", "Copo de Água", "Salões de evento Eyzen"),
    ];
    expect(getCardProgramme({ ...base, programItems })).toEqual({ kind: "columns", items: programItems });
  });

  it("uses rows for 4 items and a pointer to the message for 5+", () => {
    const four = ["9", "10", "11", "12"].map((h, i) => item(`${h}:00`, `Item ${i}`, `Local ${i}`));
    expect(getCardProgramme({ ...base, programItems: four }).kind).toBe("rows");
    const five = [...four, item("18:00", "Festa", "Local 9")];
    expect(getCardProgramme({ ...base, programItems: five })).toEqual({ kind: "summary" });
  });

  it("ignores blank programme items", () => {
    const programItems = [item("", "", ""), item("10:00", "Cerimónia", "Igreja"), item("13:00", "Copo", "Salão")];
    expect(getCardProgramme({ ...base, programItems })).toEqual({ kind: "columns", items: programItems.slice(1) });
  });
});

describe("pickCardPhoto", () => {
  it("prefers the cover photo, then the story photo, then the first gallery photo", () => {
    const galleryImages = [{ url: "https://cdn/g1.jpg" }];
    expect(pickCardPhoto({ splashImage: "https://cdn/cover.jpg", storyImage: "https://cdn/story.jpg", galleryImages })).toBe("https://cdn/cover.jpg");
    expect(pickCardPhoto({ splashImage: "", storyImage: "https://cdn/story.jpg", galleryImages })).toBe("https://cdn/story.jpg");
    expect(pickCardPhoto({ galleryImages })).toBe("https://cdn/g1.jpg");
    expect(pickCardPhoto({ galleryImages: [] })).toBeNull();
  });
});

describe("splitMemorial", () => {
  it("separates the memorial note from the name", () => {
    expect(splitMemorial("Luísa Maposse (em memória)")).toEqual({ name: "Luísa Maposse", memorial: "(em memória)" });
    expect(splitMemorial("Jorge Chambule")).toEqual({ name: "Jorge Chambule" });
  });
});

describe("getCardProgramme on a birthday", () => {
  it("shows even one moment in one place as the programme row, like a wedding's", () => {
    const items = [{ id: "1", time: "15:00", title: "Festa", location: "Jardim" }];
    expect(getCardProgramme({ type: "birthday", showProgram: true, programItems: items, location: "Jardim" })).toEqual({ kind: "columns", items });
    expect(getCardProgramme({ type: "wedding", showProgram: true, programItems: items, location: "Jardim" })).toEqual({ kind: "venue", venue: "Jardim" });
  });
});

describe("buildRsvpCardData", () => {
  it("puts a birthday's age under its headline, not the name a second time", () => {
    const birthday = { type: "birthday", honoreeName: "Ayla", honoreePronoun: "ela", brideName: "", groomName: "", eventTitle: "Ayla" };
    const card = (extra: object) => buildRsvpCardData(inv({ ...birthday, ...extra } as never), { name: "Rui", count: 1 }, "framed").coupleNames;
    expect(card({ honoreeAge: 1 })).toBe("Faz 1 ano");
    expect(card({ honoreeAge: null })).toBe("");
    expect(card({ honoreeAge: null, eventTitle: "Aniversário" })).toBe("Ayla");
  });

  it("collects the guest, couple, parents, date and programme", () => {
    const data = buildRsvpCardData(
      inv({
        groomName: "Benjamim Chambule", brideName: "Luísa Simbine",
        groomFather: "Jorge Chambule", groomMother: "Madalena Mungoi",
        brideFather: "Pascoal Simbine", brideMother: "Luísa Maposse (em memória)",
        eventDate: new Date("2026-11-28T00:00:00Z"),
        splashImage: "https://cdn/cover.jpg",
        photoShape: "heart",
      }),
      { name: "  Augusto Condela e esposa ", count: 2 },
      "framed",
    );
    expect(data).toMatchObject({
      style: "framed",
      guestName: "Augusto Condela e esposa",
      count: 2,
      coupleNames: "Benjamim Chambule & Luísa Simbine",
      parentRows: [["Jorge Chambule", "Pascoal Simbine"], ["Madalena Mungoi", "Luísa Maposse (em memória)"]],
      showChildrenLine: true,
      dateText: "Sábado, 28 de Novembro de 2026",
      photoUrl: "https://cdn/cover.jpg",
      photoShape: "heart",
    });
  });

  it("crops each photo at its own focus point, else at centre 25%", () => {
    const withFocus = buildRsvpCardData(inv({ splashImage: "https://cdn/cover.jpg", splashFocus: "40% 70%" }), { name: "Ana", count: 1 }, "photo");
    expect(withFocus.photoPosition).toBe("40% 70%");

    const noFocus = buildRsvpCardData(inv({ splashImage: "https://cdn/cover.jpg", splashFocus: null }), { name: "Ana", count: 1 }, "photo");
    expect(noFocus.photoPosition).toBe("center 25%");

    // No cover: the story photo is used, and the cover's point isn't its.
    const story = buildRsvpCardData(inv({ splashImage: "", storyImage: "https://cdn/story.jpg", splashFocus: "40% 70%" }), { name: "Ana", count: 1 }, "photo");
    expect(story).toMatchObject({ photoUrl: "https://cdn/story.jpg", photoPosition: "center 25%" });

    // ...but the story photo's own point is.
    const storyFocus = buildRsvpCardData(inv({ splashImage: "", storyImage: "https://cdn/story.jpg", storyFocus: "30% 60%" }), { name: "Ana", count: 1 }, "photo");
    expect(storyFocus.photoPosition).toBe("30% 60%");

    // No cover or story: the first gallery photo, at its own point.
    const gallery = buildRsvpCardData(inv({ splashImage: "", storyImage: "", galleryImages: JSON.stringify([{ url: "https://cdn/g1.jpg", focus: "20% 80%" }]) }), { name: "Ana", count: 1 }, "photo");
    expect(gallery).toMatchObject({ photoUrl: "https://cdn/g1.jpg", photoPosition: "20% 80%" });
  });

  it("follows the template's shape, border and colours unless the invitation overrides them", () => {
    const fromTemplate = buildRsvpCardData(inv({ templateId: "vitana", photoShape: null, borderStyle: null, customColors: null }), { name: "Ana", count: 1 }, "framed");
    expect(fromTemplate).toMatchObject({ photoShape: "arch", borderStyle: "thin", headingFont: "Playfair Display" });
    expect(fromTemplate.colors.primary).toBe("#A9784B");

    const custom = buildRsvpCardData(
      inv({ templateId: "vitana", photoShape: "circle", borderStyle: "none", customColors: JSON.stringify({ primary: "#C5A24A" }) }),
      { name: "Ana", count: 1 },
      "framed",
    );
    expect(custom).toMatchObject({ photoShape: "circle", borderStyle: "none" });
    expect(custom.colors.primary).toBe("#C5A24A");
  });

  it("draws a Dark template light by default, as most guests see the invite", () => {
    const light = buildRsvpCardData(inv({ templateId: "onyx", customColors: null }), { name: "Ana", count: 1 }, "framed");
    expect(light.colors).toMatchObject({ bg: "#FFFFFF", text: "#000000", primary: "#D4AF37" });
    const dark = buildRsvpCardData(inv({ templateId: "onyx", customColors: null, rsvpCardTheme: "dark" }), { name: "Ana", count: 1 }, "framed");
    expect(dark.colors).toMatchObject({ bg: "#0A0A0A", text: "#FFFFFF" });
  });

  it("draws a light template dark when the couple chose the dark card", () => {
    const data = buildRsvpCardData(inv({ templateId: "vitana", customColors: null, rsvpCardTheme: "dark" }), { name: "Ana", count: 1 }, "framed");
    expect(data.colors).toMatchObject({ bg: "#0A0A0A", text: "#FFFFFF", primary: "#A9784B" });
  });

  it("lets the caller override the saved theme (the Settings preview)", () => {
    const data = buildRsvpCardData(inv({ templateId: "onyx", customColors: null, rsvpCardTheme: "light" }), { name: "Ana", count: 1 }, "framed", "dark");
    expect(data.colors.bg).toBe("#0A0A0A");
  });

  it("leaves the parents (and 'dos seus filhos') off when the invite hides them", () => {
    const data = buildRsvpCardData(inv({ groomFather: "Jorge", showParents: false }), { name: "Ana", count: 1 }, "photo");
    expect(data.parentRows).toEqual([]);
    expect(data.showChildrenLine).toBe(false);
  });

  it("never shows fewer than one person", () => {
    expect(buildRsvpCardData(inv(), { name: "Ana", count: 0 }, "framed").count).toBe(1);
  });
});
