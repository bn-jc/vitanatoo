import { describe, it, expect, vi } from "vitest";
import { render, renderHook, waitFor, fireEvent } from "@testing-library/react";
import { SettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import type { Invitation } from "@/lib/invitations";
import { birthdayInvitationDefaults } from "@/lib/invitation-types";
import { BIRTHDAY_CALENDAR_MESSAGE_VARIANTS, CALENDAR_MESSAGE_PLACEHOLDERS, calendarMessageVariants, CALENDAR_MESSAGE_VARIANTS } from "@/lib/date-utils";
import { useSettingsInvitation } from "@/hooks/settings/useSettingsInvitation";
import ThankYouSettingsCard from "../ThankYouSettingsCard";
import CountdownSettings from "./CountdownSettings";
import CoupleNoteSettings from "./CoupleNoteSettings";
import CoverSettings from "./CoverSettings";
import StyleSettings from "./StyleSettings";
import SettingsSectionsPage from "@/app/dashboard/[id]/settings/sections/page";
import FirstPageSettings from "./FirstPageSettings";
import ProgramSettings from "./ProgramSettings";
import RegistrySettings from "./RegistrySettings";
import RsvpSettings from "./RsvpSettings";
import VideoSettings from "./VideoSettings";

const WEDDING = /casamento|cerim[oó]nia|noiv[oa]|casal|copo de água/i;
const ayla = {
  id: "inv1", userId: "u1", eventDate: "2027-05-01T12:00:00.000Z",
  ...birthdayInvitationDefaults({ honoreeName: "Ayla Cossa", honoreePronoun: "ela", honoreeAge: 5, templateId: "festa" }),
  registryStore: "Casa das Loiças", registryRevealDate: "2027-04-01", showRegistry: true, registryAccounts: [], registryItems: [],
} as unknown as Invitation;

const loaded = vi.hoisted(() => ({ inv: null as unknown }));
vi.mock("@/lib/users", () => ({ getCurrentUser: async () => ({ id: "u1" }) }));
vi.mock("@/lib/invitations", async (original) => ({ ...(await original<object>()), getInvitation: async () => loaded.inv, getMessages: async () => [] }));
vi.mock("next/navigation", () => {
  const router = { push: () => {} };
  return { useRouter: () => router, useParams: () => ({ id: "inv1" }), useSearchParams: () => null };
});

/** Everything the owner reads in a section: its text, hints in empty fields and tooltips. */
function words(section: React.ReactElement, inv: Invitation) {
  const value = { inv, updateInv: vi.fn(), handleFileSelect: vi.fn(), setConfirmModal: vi.fn() } as unknown as React.ContextType<typeof SettingsContext>;
  const { container } = render(<SettingsContext.Provider value={value}>{section}</SettingsContext.Provider>);
  container.querySelectorAll(".settings-section-toggle[aria-expanded=false]").forEach((toggle) => fireEvent.click(toggle));
  const fields = [...container.querySelectorAll("*")].flatMap((el) => ["placeholder", "title", "aria-label"].map((a) => el.getAttribute(a) ?? ""));
  // {{casal}} is only the placeholder's name: it becomes the birthday person's.
  return [container.textContent, ...fields].join(" ").replaceAll("{{casal}}", "");
}

const everything = { showStory: true, showGallery: true, showVideo: true, showSeating: true };

describe("a birthday's settings never speak of a wedding", () => {
  it.each([
    ["Contagem", <CountdownSettings key="1" />], ["Nota", <CoupleNoteSettings key="2" />], ["Capa", <CoverSettings key="3" />],
    ["Primeira página", <FirstPageSettings key="4" />], ["Programa", <ProgramSettings key="5" />], ["Presentes", <RegistrySettings key="6" />],
    ["Presença", <RsvpSettings key="7" />], ["Vídeo", <VideoSettings key="9" />], ["Agradecimento", <ThankYouSettingsCard key="8" inv={{ ...ayla, thankYouEnabled: true }} updateInv={vi.fn()} />],
  ])("%s", (_name, section) => {
    expect(words(section, { ...ayla, eventTitle: "", splashIntro: "" })).not.toMatch(WEDDING);
  });

  it("has no wedding section, whatever is on", () => {
    const page = words(<SettingsSectionsPage />, { ...ayla, ...everything });
    expect(page).not.toMatch(WEDDING);
    expect(page).not.toMatch(/bênção|Nossa História|Mensagens › Enviar/i);
  });

  it("the look has the birthday's own choices, with the photo's shape", () => {
    const look = words(<StyleSettings />, ayla);
    expect(look).not.toMatch(WEDDING);
    expect(look).toMatch(/Formato da foto/);
    expect(look).toMatch(/Balões a voar/);
  });

  it("a wedding has its own sections, and nothing of a birthday's", () => {
    const wedding = { ...ayla, ...everything, type: "wedding", templateId: "marfim", layout: "centered", brideName: "Ana", groomName: "Rui", specialEffect: "none", decoration: null } as unknown as Invitation;
    const all = words(<><SettingsSectionsPage /><StyleSettings /><CoverSettings /></>, wedding);
    for (const own of [/Pais & Bênção/, /O Casal/, /Nota dos noivos/, /Nossa História/]) expect(all).toMatch(own);
    expect(all).not.toMatch(/anivers|quem faz anos|balões|brincadeiras|Real 👑/i);
  });

  it("a wedding still suggests its ceremonies", () => {
    expect(words(<ProgramSettings />, { id: "w", type: "wedding", showProgram: true, programItems: [{ id: "1", time: "", title: "" }] } as unknown as Invitation)).toContain("Ex: Cerimónia Religiosa");
  });

  it("the calendar styles are a birthday's own", () => {
    expect(calendarMessageVariants(ayla)).toBe(BIRTHDAY_CALENDAR_MESSAGE_VARIANTS);
    expect(calendarMessageVariants({ type: "wedding" })).toBe(CALENDAR_MESSAGE_VARIANTS);
    const known = CALENDAR_MESSAGE_PLACEHOLDERS.map((p) => p.token as string);
    for (const { template } of BIRTHDAY_CALENDAR_MESSAGE_VARIANTS) {
      expect(template.replaceAll("{{casal}}", "")).not.toMatch(WEDDING);
      for (const token of template.match(/\{\{\w+\}\}/g) ?? []) expect(known).toContain(token);
    }
  });

  it("opening the settings fills cleared texts with a birthday's words", async () => {
    loaded.inv = { ...ayla, splashIntro: "", eventTitle: "", welcomeText: "" };
    const { result } = renderHook(() => useSettingsInvitation());
    await waitFor(() => expect(result.current.inv).toBeTruthy());
    expect(result.current.inv).toMatchObject({ splashIntro: "Convite de Aniversário", eventTitle: "Ayla", welcomeText: "Convidamos para o aniversário da" });
  });
});
