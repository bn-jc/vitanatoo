import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useSettingsAutosave, invitationNameProblems } from "./useSettingsAutosave";
import { saveInvitation, type Invitation } from "@/lib/invitations";

vi.mock("@/lib/invitations", () => ({ saveInvitation: vi.fn() }));
const saveMock = vi.mocked(saveInvitation);

const inv = { id: "inv1", brideName: "Ana", groomName: "João" } as Invitation;

function setup(overrides: Partial<{ inv: Invitation; isDirty: boolean }> = {}) {
  const markClean = vi.fn();
  const onSuccess = vi.fn();
  const onError = vi.fn();
  const hook = renderHook(() =>
    useSettingsAutosave({ inv: overrides.inv ?? inv, isDirty: overrides.isDirty ?? true, markClean, onSuccess, onError })
  );
  return { ...hook, markClean, onSuccess, onError };
}

beforeEach(() => {
  vi.useFakeTimers();
  saveMock.mockReset();
});
afterEach(() => vi.useRealTimers());

describe("invitationNameProblems", () => {
  it("is empty when the names are fine", () => {
    expect(invitationNameProblems(inv)).toEqual([]);
  });

  it("names a missing partner's name", () => {
    expect(invitationNameProblems({ ...inv, brideName: "" })[0]).toMatch(/^Nome da Noiva: /);
  });
});

describe("invitationNameProblems on a birthday", () => {
  const birthday = { ...inv, type: "birthday" as const, brideName: "", groomName: "", honoreeName: "Ayla", honoreeAge: 1 };

  it("doesn't ask for the couple's names, only the birthday's", () => {
    expect(invitationNameProblems(birthday)).toEqual([]);
    expect(invitationNameProblems({ ...birthday, honoreeName: "" })[0]).toMatch(/^Nome do aniversariante: /);
  });

  it("refuses an impossible age but not a blank one", () => {
    expect(invitationNameProblems({ ...birthday, honoreeAge: null })).toEqual([]);
    expect(invitationNameProblems({ ...birthday, honoreeAge: 0 })).toHaveLength(1);
  });
});

describe("useSettingsAutosave", () => {
  it("saves 1.5s after an edit and marks the copy clean", async () => {
    saveMock.mockResolvedValue(inv);
    const { result, markClean } = setup();
    await act(async () => { await vi.advanceTimersByTimeAsync(1500); });
    expect(saveMock).toHaveBeenCalledWith(inv);
    expect(markClean).toHaveBeenCalledWith(inv);
    expect(result.current.autoSaveStatus).toBe("saved");
  });

  it("a failed auto-save is reported, not shown as saved, and the changes stay unsaved", async () => {
    saveMock.mockResolvedValue(null);
    const { result, markClean, onError } = setup();
    await act(async () => { await vi.advanceTimersByTimeAsync(1500); });
    expect(markClean).not.toHaveBeenCalled();
    expect(result.current.autoSaveStatus).toBe("error");
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it("doesn't auto-save while a name is invalid", async () => {
    setup({ inv: { ...inv, groomName: "" } });
    await act(async () => { await vi.advanceTimersByTimeAsync(5000); });
    expect(saveMock).not.toHaveBeenCalled();
  });

  it("the button says what to fix instead of saving", async () => {
    const { result, onError } = setup({ inv: { ...inv, groomName: "" }, isDirty: false });
    let ok = true;
    await act(async () => { ok = await result.current.handleSave(); });
    expect(ok).toBe(false);
    expect(saveMock).not.toHaveBeenCalled();
    expect(onError.mock.calls[0][0]).toMatch(/^Corrija antes de guardar: Nome do Noivo: /);
  });

  it("the button reports a failed save", async () => {
    saveMock.mockResolvedValue(null);
    const { result, markClean, onError } = setup({ isDirty: false });
    let ok = true;
    await act(async () => { ok = await result.current.handleSave(); });
    expect(ok).toBe(false);
    expect(markClean).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalled();
    expect(result.current.autoSaveStatus).toBe("error");
  });
});
