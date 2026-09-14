import { describe, it, expect, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useMessageTemplates } from "./useMessageTemplates";

beforeEach(() => {
  localStorage.clear();
});

describe("useMessageTemplates", () => {
  it("defaults to the built-in templates when nothing is saved", () => {
    const { result } = renderHook(() => useMessageTemplates("inv1"));
    expect(result.current.waTemplate).toContain("{{nome}}");
    expect(result.current.nudgeTemplate).toContain("{{nome}}");
    expect(result.current.infoTemplate).toContain("{{nome}}");
  });

  it("loads previously saved per-invitation templates", () => {
    localStorage.setItem("vitanatoo_wa_template_inv1", "Custom invite");
    localStorage.setItem("vitanatoo_wa_nudge_template_inv1", "Custom nudge");
    localStorage.setItem("vitanatoo_wa_info_template_inv1", "Custom info");

    const { result } = renderHook(() => useMessageTemplates("inv1"));
    expect(result.current.waTemplate).toBe("Custom invite");
    expect(result.current.nudgeTemplate).toBe("Custom nudge");
    expect(result.current.infoTemplate).toBe("Custom info");
  });

  it("falls back to the legacy non-namespaced key when no per-invitation value exists", () => {
    localStorage.setItem("vitanatoo_wa_template", "Legacy invite");
    const { result } = renderHook(() => useMessageTemplates("inv1"));
    expect(result.current.waTemplate).toBe("Legacy invite");
  });

  it("persists updates to localStorage, scoped to the invitation", () => {
    const { result } = renderHook(() => useMessageTemplates("inv1"));
    act(() => result.current.setWaTemplate("Updated invite"));
    expect(result.current.waTemplate).toBe("Updated invite");
    expect(localStorage.getItem("vitanatoo_wa_template_inv1")).toBe("Updated invite");
  });

  it("keeps templates isolated per invitation", () => {
    localStorage.setItem("vitanatoo_wa_template_inv1", "Invite A");
    localStorage.setItem("vitanatoo_wa_template_inv2", "Invite B");

    const { result: a } = renderHook(() => useMessageTemplates("inv1"));
    const { result: b } = renderHook(() => useMessageTemplates("inv2"));
    expect(a.current.waTemplate).toBe("Invite A");
    expect(b.current.waTemplate).toBe("Invite B");
  });
});
