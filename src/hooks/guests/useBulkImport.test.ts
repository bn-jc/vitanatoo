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

function setup(overrides: { eventSlug?: string; guests?: never[]; tables?: never[]; groups?: never[] } = {}) {
  const setGuests = vi.fn();
  const setTables = vi.fn();
  const setGroups = vi.fn();
  const onSuccess = vi.fn();
  const onError = vi.fn();

  const { result } = renderHook(() =>
    useBulkImport({
      invitationId: "inv1",
      eventSlug: overrides.eventSlug ?? "sabado",
      guests: overrides.guests ?? [],
      tables: overrides.tables ?? [],
      groups: overrides.groups ?? [],
      setGuests,
      setTables,
      setGroups,
      onSuccess,
      onError,
    })
  );

  return { result, setGuests, setTables, setGroups, onSuccess, onError };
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

  it("reads the Convidados sheet of an exported file, not the Instruções sheet before it", async () => {
    const { result } = setup({
      guests: [{ id: "g1", name: "Ana", count: 2, tableId: "t1", status: "CONFIRMED" } as never],
      tables: [{ id: "t1", name: "Mesa 1", capacity: 4 } as never],
    });
    let capturedBlob: Blob | undefined;
    vi.stubGlobal("URL", { ...URL, createObjectURL: vi.fn((blob: Blob) => ((capturedBlob = blob), "blob:mock-url")) });
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    await act(() => result.current.handleExport());
    clickSpy.mockRestore();
    vi.unstubAllGlobals();

    const exported = new File([capturedBlob as Blob], "convidados.xlsx");
    await act(() => result.current.handleBulkUpload(makeChangeEvent(exported)));

    await waitFor(() => expect(result.current.importPreview).not.toBeNull());
    expect(result.current.importPreview?.guests).toEqual([expect.objectContaining({ id: "g1", name: "Ana", count: 2, tableName: "Mesa 1" })]);
    expect(result.current.importPreview?.errors).toEqual([]);
  });

  it("warns, and reads the guest sheet, when an exported file's Convidados sheet was renamed", async () => {
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([["Instruções"], ["Texto"]]), "Instruções");
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([["Painel"]]), "Painel");
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([["Nome", "Telefone", "Pessoas"], ["Ana", "841234567", "2"]]), "Lista");
    const buf = XLSX.write(book, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
    const { result } = setup();

    await act(() => result.current.handleBulkUpload(makeChangeEvent(new File([buf], "convidados.xlsx"))));

    await waitFor(() => expect(result.current.importPreview).not.toBeNull());
    expect(result.current.importPreview?.guests).toEqual([expect.objectContaining({ name: "Ana" })]);
    expect(result.current.importPreview?.warnings[0]).toContain('"Convidados"');
    expect(result.current.importPreview?.warnings[0]).toContain('"Lista"');
  });

  it("doesn't warn about the sheet for a one-sheet file", async () => {
    const { result } = setup();
    await act(() => result.current.handleBulkUpload(makeChangeEvent(aoaFile([["Nome"], ["Ana"]]))));
    await waitFor(() => expect(result.current.importPreview).not.toBeNull());
    expect(result.current.importPreview?.warnings).toEqual([]);
  });

  it("names the missing Convidados sheet when the sheet it read has no guests", async () => {
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([["Nome", "Telefone"]]), "Folha1");
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([["Nome"], ["Ana"]]), "Folha2");
    const buf = XLSX.write(book, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
    const { result, onError } = setup();

    await act(() => result.current.handleBulkUpload(makeChangeEvent(new File([buf], "convidados.xlsx"))));

    await waitFor(() => expect(onError).toHaveBeenCalled());
    expect(onError).toHaveBeenCalledWith(expect.stringContaining('"Convidados"'));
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
      json: async () => ({ createdGuests: [{ id: "g1", name: "Ana" }], updatedGuests: [], updatedTables: [{ id: "t1" }] }),
    } as Response);

    await act(() => result.current.handleConfirmImport());

    expect(fetch).toHaveBeenCalledWith("/api/guests/bulk", expect.objectContaining({ method: "POST" }));
    expect(setTables).toHaveBeenCalledWith([{ id: "t1" }]);
    expect(setGuests).toHaveBeenCalledWith(expect.any(Function));
    expect(onSuccess).toHaveBeenCalledWith("Importação concluída: 1 adicionados.");
    expect(result.current.importPreview).toBeNull();
  });

  it("takes the server's group list after an import that used the Grupo column, and leaves groups alone otherwise", async () => {
    const { result, setGroups } = setup();
    act(() => result.current.setImportPreview({ show: true, guests: [{ name: "Ana", groupName: "Amigos" } as never], fileName: "x.csv", errors: [], warnings: [] }));
    vi.mocked(fetch).mockResolvedValue({
      ok: true,
      json: async () => ({ createdGuests: [{ id: "g1", name: "Ana" }], updatedGuests: [], updatedTables: [], updatedGroups: [{ id: "grp1", name: "Amigos" }] }),
    } as Response);
    await act(() => result.current.handleConfirmImport());
    expect(setGroups).toHaveBeenCalledWith([{ id: "grp1", name: "Amigos" }]);

    setGroups.mockClear();
    act(() => result.current.setImportPreview({ show: true, guests: [{ name: "Rui" } as never], fileName: "x.csv", errors: [], warnings: [] }));
    vi.mocked(fetch).mockResolvedValue({
      ok: true,
      json: async () => ({ createdGuests: [{ id: "g2", name: "Rui" }], updatedGuests: [], updatedTables: [] }),
    } as Response);
    await act(() => result.current.handleConfirmImport());
    expect(setGroups).not.toHaveBeenCalled();
  });

  it("merges updated guests back into state by ID and appends created guests", async () => {
    const { result, setGuests, onSuccess } = setup();
    act(() => result.current.setImportPreview({ show: true, guests: [{ id: "g1", name: "Ana" } as never], fileName: "x.csv", errors: [], warnings: [] }));

    vi.mocked(fetch).mockResolvedValue({
      ok: true,
      json: async () => ({ createdGuests: [], updatedGuests: [{ id: "g1", name: "Ana Atualizada" }], updatedTables: [] }),
    } as Response);

    await act(() => result.current.handleConfirmImport());

    const updater = setGuests.mock.calls[0][0];
    expect(updater([{ id: "g1", name: "Ana" }, { id: "g2", name: "Bruno" }])).toEqual([
      { id: "g1", name: "Ana Atualizada" },
      { id: "g2", name: "Bruno" },
    ]);
    expect(onSuccess).toHaveBeenCalledWith("Importação concluída: 1 atualizados.");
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

/** Reads a Blob into an ArrayBuffer — jsdom's Blob has no `.arrayBuffer()`. */
async function blobToArrayBuffer(blob: Blob): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = reject;
    reader.readAsArrayBuffer(blob);
  });
}

/** Reads a downloaded .xlsx Blob back into its workbook, for assertions. */
async function readXlsxBlob(blob: Blob): Promise<XLSX.WorkBook> {
  const buffer = await blobToArrayBuffer(blob);
  return XLSX.read(buffer, { type: "array" });
}

/** Flattens the downloaded workbook's "Convidados" sheet into its cell
 * values, for assertions. */
async function readConvidadosRows(blob: Blob): Promise<string> {
  const workbook = await readXlsxBlob(blob);
  const sheet = workbook.Sheets["Convidados"];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1 });
  return rows.flat().join("|");
}

describe("useBulkImport.handleExport", () => {
  it("creates a downloadable .xlsx link, clicks it, and cleans it up", async () => {
    const { result } = setup();
    const createObjectURL = vi.fn().mockReturnValue("blob:mock-url");
    vi.stubGlobal("URL", { ...URL, createObjectURL });
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const appendSpy = vi.spyOn(document.body, "appendChild");
    const removeSpy = vi.spyOn(document.body, "removeChild");

    await act(() => result.current.handleExport());

    expect(createObjectURL).toHaveBeenCalled();
    const blob = createObjectURL.mock.calls[0][0] as Blob;
    expect(blob.type).toBe("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    expect(clickSpy).toHaveBeenCalled();
    expect(appendSpy).toHaveBeenCalled();
    expect(removeSpy).toHaveBeenCalled();

    clickSpy.mockRestore();
    appendSpy.mockRestore();
    removeSpy.mockRestore();
    vi.unstubAllGlobals();
  });

  it("with no guests yet, downloads a template: the four sheets, a header row and example rows", async () => {
    const { result } = setup({ tables: [{ id: "t1", name: "Mesa 1", capacity: 4 } as never] });
    let capturedBlob: Blob | undefined;
    const createObjectURL = vi.fn((blob: Blob) => {
      capturedBlob = blob;
      return "blob:mock-url";
    });
    vi.stubGlobal("URL", { ...URL, createObjectURL });
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    await act(() => result.current.handleExport());

    const workbook = await readXlsxBlob(capturedBlob as Blob);
    expect(workbook.SheetNames).toEqual(["Instruções", "Painel", "Convidados", "Gestão de Mesas"]);
    const convidados = XLSX.utils.sheet_to_json<unknown[]>(workbook.Sheets["Convidados"], { header: 1 });
    expect(convidados[0]).toContain("Nome"); // header row
    expect(convidados.flat()).toContain("João Silva"); // example row

    clickSpy.mockRestore();
    vi.unstubAllGlobals();
  });

  it("never adds the example rows next to real guests", async () => {
    const { result } = setup({
      guests: [{ id: "g1", name: "Ana", count: 2, tableId: "t1", status: "CONFIRMED" } as never],
      tables: [{ id: "t1", name: "Mesa 1", capacity: 4 } as never],
    });
    let capturedBlob: Blob | undefined;
    const createObjectURL = vi.fn((blob: Blob) => {
      capturedBlob = blob;
      return "blob:mock-url";
    });
    vi.stubGlobal("URL", { ...URL, createObjectURL });
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    await act(() => result.current.handleExport());

    const workbook = await readXlsxBlob(capturedBlob as Blob);
    const convidados = XLSX.utils.sheet_to_json<unknown[]>(workbook.Sheets["Convidados"], { header: 1 });
    expect(convidados.flat()).toContain("Ana");
    expect(convidados.flat()).not.toContain("João Silva");

    clickSpy.mockRestore();
    vi.unstubAllGlobals();
  });

  it("downloads an .xlsx workbook of the current guests when there are some", async () => {
    const { result } = setup({
      guests: [{ id: "g1", name: "Ana", count: 1, tableId: "t1", status: "CONFIRMED" } as never],
      tables: [{ id: "t1", name: "Mesa 1" } as never],
    });
    const createObjectURL = vi.fn().mockReturnValue("blob:mock-url");
    vi.stubGlobal("URL", { ...URL, createObjectURL });
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    await act(() => result.current.handleExport());

    expect(createObjectURL).toHaveBeenCalled();
    expect(clickSpy).toHaveBeenCalled();

    clickSpy.mockRestore();
    vi.unstubAllGlobals();
  });

  it("includes all four sheets: Instruções, Painel, Convidados, Gestão de Mesas", async () => {
    const { result } = setup({
      guests: [{ id: "g1", name: "Ana", count: 1, tableId: "t1", status: "CONFIRMED" } as never],
      tables: [{ id: "t1", name: "Mesa 1", capacity: 4 } as never],
    });
    let capturedBlob: Blob | undefined;
    const createObjectURL = vi.fn((blob: Blob) => {
      capturedBlob = blob;
      return "blob:mock-url";
    });
    vi.stubGlobal("URL", { ...URL, createObjectURL });
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    await act(() => result.current.handleExport());

    const workbook = await readXlsxBlob(capturedBlob as Blob);
    expect(workbook.SheetNames).toEqual(["Instruções", "Painel", "Convidados", "Gestão de Mesas"]);
    const convidados = XLSX.utils.sheet_to_json<unknown[]>(workbook.Sheets["Convidados"], { header: 1 });
    expect(convidados.flat()).toContain("Ana");
    const gestaoDeMesas = XLSX.utils.sheet_to_json<unknown[]>(workbook.Sheets["Gestão de Mesas"], { header: 1 });
    expect(gestaoDeMesas.flat()).toContain("Mesa 1");

    clickSpy.mockRestore();
    vi.unstubAllGlobals();
  });

  it("embeds a native occupancy chart (drawing + chart parts) in the 'Gestão de Mesas' sheet", async () => {
    const { result } = setup({
      guests: [{ id: "g1", name: "Ana", count: 1, tableId: "t1", status: "CONFIRMED" } as never],
      tables: [{ id: "t1", name: "Mesa 1", capacity: 4 } as never],
    });
    let capturedBlob: Blob | undefined;
    const createObjectURL = vi.fn((blob: Blob) => {
      capturedBlob = blob;
      return "blob:mock-url";
    });
    vi.stubGlobal("URL", { ...URL, createObjectURL });
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    await act(() => result.current.handleExport());

    const JSZip = (await import("jszip")).default;
    const buffer = await blobToArrayBuffer(capturedBlob as Blob);
    const zip = await JSZip.loadAsync(buffer);
    expect(zip.file("xl/charts/chart1.xml")).not.toBeNull();
    expect(zip.file("xl/drawings/drawing1.xml")).not.toBeNull();
    const chartXml = await zip.file("xl/charts/chart1.xml")!.async("string");
    expect(chartXml).toContain("Capacidade vs. Ocupados por Mesa");
    expect(chartXml).toContain("'Gestão de Mesas'!$A$10:$A$10");

    clickSpy.mockRestore();
    vi.unstubAllGlobals();
  });

  it("skips the chart entirely when there are no tables", async () => {
    const { result } = setup({
      guests: [{ id: "g1", name: "Ana", count: 1, status: "CONFIRMED" } as never],
      tables: [],
    });
    let capturedBlob: Blob | undefined;
    const createObjectURL = vi.fn((blob: Blob) => {
      capturedBlob = blob;
      return "blob:mock-url";
    });
    vi.stubGlobal("URL", { ...URL, createObjectURL });
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    await act(() => result.current.handleExport());

    const JSZip = (await import("jszip")).default;
    const buffer = await blobToArrayBuffer(capturedBlob as Blob);
    const zip = await JSZip.loadAsync(buffer);
    expect(zip.file("xl/charts/chart1.xml")).toBeNull();

    clickSpy.mockRestore();
    vi.unstubAllGlobals();
  });

  it("includes each guest's full invite link, built from the event slug and guest slug", async () => {
    const { result } = setup({
      eventSlug: "sabado",
      guests: [{ id: "g1", name: "Ana", slug: "ana", count: 1, status: "CONFIRMED" } as never],
      tables: [],
    });
    let capturedBlob: Blob | undefined;
    const createObjectURL = vi.fn((blob: Blob) => {
      capturedBlob = blob;
      return "blob:mock-url";
    });
    vi.stubGlobal("URL", { ...URL, createObjectURL });
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    await act(() => result.current.handleExport());

    const flat = await readConvidadosRows(capturedBlob as Blob);
    expect(flat).toContain("/sabado/ana");

    clickSpy.mockRestore();
    vi.unstubAllGlobals();
  });

  it("writes each guest's group name in the Grupo column", async () => {
    const { result } = setup({
      guests: [{ id: "g1", name: "Ana", slug: "ana", count: 1, status: "PENDING", groupId: "grp1" } as never],
      groups: [{ id: "grp1", name: "Amigos" } as never],
    });
    let capturedBlob: Blob | undefined;
    const createObjectURL = vi.fn((blob: Blob) => {
      capturedBlob = blob;
      return "blob:mock-url";
    });
    vi.stubGlobal("URL", { ...URL, createObjectURL });
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    await act(() => result.current.handleExport());

    const flat = await readConvidadosRows(capturedBlob as Blob);
    expect(flat).toContain("Grupo");
    expect(flat).toContain("Amigos");

    clickSpy.mockRestore();
    vi.unstubAllGlobals();
  });
});
