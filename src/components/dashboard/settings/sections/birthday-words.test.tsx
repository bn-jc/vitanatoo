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
  const toggle = container.querySelector(".settings-section-toggle");
  if (toggle) fireEvent.click(toggle);
  const fields = [...container.querySelectorAll("*")].flatMap((el) => ["placeholder", "title", "aria-label"].map((a) => el.getAttribute(a) ?? ""));
  // {{casal}} is only the placeholder's name: it becomes the birthday person's.
  return [container.textContent, ...fields].join(" ").replaceAll("{{casal}}", "");
}

describe("a birthday's settings never speak of a wedding", () => {
  it.each([
    ["Contagem", <CountdownSettings key="1" />], ["Nota", <CoupleNoteSettings key="2" />], ["Capa", <CoverSettings key="3" />],
    ["Primeira página", <FirstPageSettings key="4" />], ["Programa", <ProgramSettings key="5" />], ["Presentes", <RegistrySettings key="6" />],
    ["Presença", <RsvpSettings key="7" />], ["Vídeo", <VideoSettings key="9" />], ["Agradecimento", <ThankYouSettingsCard key="8" inv={{ ...ayla, thankYouEnabled: true }} updateInv={vi.fn()} />],
  ])("%s", (_name, section) => {
    expect(words(section, { ...ayla, eventTitle: "", splashIntro: "" })).not.toMatch(WEDDING);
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
