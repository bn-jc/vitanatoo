import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import * as XLSX from "xlsx";

// Named ESM exports can't be spied on directly (the module namespace isn't
// configurable) — wrap `read` in a mock that defaults to the real
// implementation, so individual tests can override it with mockReturnValueOnce.
vi.mock("xlsx", async (importOriginal) => {
  const actual = await importOriginal<typeof import("xlsx")>();
  return { ...actual, read: vi.fn(actual.read) };
});

import { useBulkImport } from "./useBulkImport";
import type { Guest, Invitation } from "@/lib/invitations";

function aoaFile(rows: unknown[][], name = "guests.xlsx") {
  const sheet = XLSX.utils.aoa_to_sheet(rows);
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "Sheet1");
  const buf = XLSX.write(book, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
  return new File([buf], name, { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}

function makeChangeEvent(file: File | null) {
  const target = { files: file ? [file] : [], value: "x" };
  return { target } as unknown as React.ChangeEvent<HTMLInputElement>;
}

function setup(overrides: { inv?: Partial<Invitation> | null; guests?: Guest[] } = {}) {
  const setGuests = vi.fn();
  const setTables = vi.fn();
  const onSuccess = vi.fn();
  const onError = vi.fn();
  const inv = overrides.inv === null ? null : ({ tier: "tier3", ...overrides.inv } as Invitation);

  const { result } = renderHook(() =>
    useBulkImport({
      invitationId: "inv1",
      inv,
      guests: overrides.guests ?? [],
      setGuests,
      setTables,
      onSuccess,
      onError,
    })
  );

  return { result, setGuests, setTables, onSuccess, onError };
}

describe("useBulkImport.handleBulkUpload", () => {
  it("does nothing when no file is selected", async () => {
    const { result, onError } = setup();
    await act(() => result.current.handleBulkUpload(makeChangeEvent(null)));
    expect(onError).not.toHaveBeenCalled();
    expect(result.current.importPreview).toBeNull();
  });

  it("shows a preview with the parsed guests on a valid file", async () => {
    const { result } = setup();
    const event = makeChangeEvent(aoaFile([["Nome", "Telefone", "Pessoas"], ["Ana", "841234567", "2"]]));
    await act(() => result.current.handleBulkUpload(event));

    await waitFor(() => expect(result.current.importPreview).not.toBeNull());
    expect(result.current.importPreview?.guests).toHaveLength(1);
    expect(result.current.importPreview?.guests[0].name).toBe("Ana");
    expect(result.current.importPreview?.fileName).toBe("guests.xlsx");
    expect(result.current.importPreview?.errors).toEqual([]);
  });

  it("resets the input's value after processing", async () => {
    const { result } = setup();
    const event = makeChangeEvent(aoaFile([["Ana", "", "1"]]));
    await act(() => result.current.handleBulkUpload(event));
    await waitFor(() => expect(result.current.importPreview).not.toBeNull());
    expect(event.target.value).toBe("");
  });

  it("reports an error when the workbook's declared sheet doesn't actually resolve (defensive branch)", async () => {
    // XLSX's own writer refuses to produce a genuinely sheet-less workbook,
    // so this malformed-but-declared-valid shape is only reachable by
    // stubbing XLSX.read for this one case, not via a real file round-trip.
    vi.mocked(XLSX.read).mockReturnValueOnce({ SheetNames: ["Sheet1"], Sheets: {} } as never);
    const { result, onError } = setup();

    await act(() => result.current.handleBulkUpload(makeChangeEvent(aoaFile([["Ana"]]))));
    await waitFor(() => expect(onError).toHaveBeenCalled());
    expect(onError).toHaveBeenCalledWith(expect.stringContaining("inválido"));
  });

  it("reports an error for a sheet with no rows", async () => {
    const { result, onError } = setup();
    await act(() => result.current.handleBulkUpload(makeChangeEvent(aoaFile([]))));
    await waitFor(() => expect(onError).toHaveBeenCalled());
    expect(onError).toHaveBeenCalledWith(expect.stringContaining("vazio"));
  });

  it("reports an error when there are no valid guests and no per-row errors", async () => {
    // A header row alone (detected and skipped) with no data rows behind it
    // parses to zero guests and zero errors — not the same as an empty file.
    const { result, onError } = setup();
    await act(() => result.current.handleBulkUpload(makeChangeEvent(aoaFile([["Nome", "Telefone"]]))));
    await waitFor(() => expect(onError).toHaveBeenCalled());
    expect(onError).toHaveBeenCalledWith(expect.stringContaining("Nenhum convidado válido"));
  });

  it("surfaces the tier's guest limit in a row-level error via parseGuestRows", async () => {
    const { result } = setup({ inv: { tier: "tier1" }, guests: [{ count: 99 } as Guest] });
    await act(() => result.current.handleBulkUpload(makeChangeEvent(aoaFile([["Ana", "", "5"]]))));
    await waitFor(() => expect(result.current.importPreview).not.toBeNull());
    expect(result.current.importPreview?.errors[0]).toContain("Limite do Plano Excedido");
  });
});

describe("useBulkImport.handleConfirmImport", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });
  afterEach(() => vi.unstubAllGlobals());

  it("does nothing when there is no preview or it has no guests", async () => {
    const { result } = setup();
    await act(() => result.current.handleConfirmImport());
    expect(fetch).not.toHaveBeenCalled();
  });

  it("posts the previewed guests, updates tables/guests, and clears the preview on success", async () => {
    const { result, setGuests, setTables, onSuccess } = setup();
    act(() => result.current.setImportPreview({ show: true, guests: [{ name: "Ana" } as never], fileName: "x.csv", errors: [], warnings: [] }));

    vi.mocked(fetch).mockResolvedValue({
      ok: true,
      json: async () => ({ finalGuests: [{ id: "g1", name: "Ana" }], updatedTables: [{ id: "t1" }] }),
    } as Response);

    await act(() => result.current.handleConfirmImport());

    expect(fetch).toHaveBeenCalledWith("/api/guests/bulk", expect.objectContaining({ method: "POST" }));
    expect(setTables).toHaveBeenCalledWith([{ id: "t1" }]);
    expect(setGuests).toHaveBeenCalledWith(expect.any(Function));
    expect(onSuccess).toHaveBeenCalledWith("1 convidados importados com sucesso!");
    expect(result.current.importPreview).toBeNull();
  });

  it("reports the server's error message on a non-ok response", async () => {
    const { result, onError } = setup();
    act(() => result.current.setImportPreview({ show: true, guests: [{ name: "Ana" } as never], fileName: "x.csv", errors: [], warnings: [] }));
    vi.mocked(fetch).mockResolvedValue({ ok: false, status: 403, json: async () => ({ error: "Limite excedido" }) } as Response);

    await act(() => result.current.handleConfirmImport());
    expect(onError).toHaveBeenCalledWith("Limite excedido");
  });

  it("falls back to a generic error message when fetch itself rejects", async () => {
    const { result, onError } = setup();
    act(() => result.current.setImportPreview({ show: true, guests: [{ name: "Ana" } as never], fileName: "x.csv", errors: [], warnings: [] }));
    vi.mocked(fetch).mockRejectedValue(new Error("network down"));

    await act(() => result.current.handleConfirmImport());
    expect(onError).toHaveBeenCalledWith("network down");
  });

  it("toggles importing to true during the request and back to false afterward", async () => {
    const { result } = setup();
    act(() => result.current.setImportPreview({ show: true, guests: [{ name: "Ana" } as never], fileName: "x.csv", errors: [], warnings: [] }));
    let resolveFetch!: (v: unknown) => void;
    vi.mocked(fetch).mockReturnValue(new Promise((resolve) => { resolveFetch = resolve; }) as never);

    let pending!: Promise<void>;
    act(() => { pending = result.current.handleConfirmImport(); });
    expect(result.current.importing).toBe(true);

    resolveFetch({ ok: true, json: async () => ({}) });
    await act(async () => { await pending; });
    expect(result.current.importing).toBe(false);
  });
});

describe("useBulkImport.downloadCSVTemplate", () => {
  it("creates a downloadable CSV link, clicks it, and cleans it up", () => {
    const { result } = setup();
    const createObjectURL = vi.fn().mockReturnValue("blob:mock-url");
    vi.stubGlobal("URL", { ...URL, createObjectURL });
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const appendSpy = vi.spyOn(document.body, "appendChild");
    const removeSpy = vi.spyOn(document.body, "removeChild");

    result.current.downloadCSVTemplate();

    expect(createObjectURL).toHaveBeenCalled();
    expect(clickSpy).toHaveBeenCalled();
    expect(appendSpy).toHaveBeenCalled();
    expect(removeSpy).toHaveBeenCalled();

    clickSpy.mockRestore();
    appendSpy.mockRestore();
    removeSpy.mockRestore();
    vi.unstubAllGlobals();
  });
});
