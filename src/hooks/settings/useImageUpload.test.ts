import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useImageUpload } from "./useImageUpload";
import { findFaces } from "@/lib/face-detect";
import { drawPhoto, openPhoto, uploadCanvas, uploadFramedPhoto } from "@/lib/photo-upload";

vi.mock("@/lib/face-detect", () => ({ findFaces: vi.fn(), warmFaceDetector: vi.fn() }));
vi.mock("@/lib/photo-upload", () => ({ openPhoto: vi.fn(), drawPhoto: vi.fn(), uploadCanvas: vi.fn(), uploadFramedPhoto: vi.fn() }));
import type { Invitation } from "@/lib/invitations";
import type { ConfirmModalState } from "@/components/ui/ConfirmModal";

// ---------------------------------------------------------------------------
// Coarse-grained browser API stand-ins. jsdom doesn't implement canvas 2d
// context / toBlob, doesn't drive Image loading, and a real XMLHttpRequest
// would try to hit a real network. We stub exactly the surface this hook
// touches rather than faithfully emulating each API end-to-end.
// ---------------------------------------------------------------------------

class MockXHR {
  static instances: MockXHR[] = [];
  status = 0;
  responseText = "";
  upload = { onprogress: null as ((e: { lengthComputable: boolean; loaded: number; total: number }) => void) | null };
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  open = vi.fn();
  send = vi.fn();
  constructor() {
    MockXHR.instances.push(this);
  }
  respond(status: number, body: unknown) {
    this.status = status;
    this.responseText = JSON.stringify(body);
    this.onload?.();
  }
}

function setup(overrides: { inv?: Partial<Invitation> | null } = {}) {
  const updateInv = vi.fn();
  const onSuccess = vi.fn();
  const onError = vi.fn();
  const setConfirmModal = vi.fn();
  const inv = overrides.inv === null ? null : ({ galleryImages: [], ...overrides.inv } as Invitation);

  const { result } = renderHook(() => useImageUpload({ inv, updateInv, onSuccess, onError, setConfirmModal }));
  return { result, updateInv, onSuccess, onError, setConfirmModal };
}

function makeChangeEvent(file: File | null) {
  return { target: { files: file ? [file] : [] } } as unknown as React.ChangeEvent<HTMLInputElement>;
}

beforeEach(() => {
  MockXHR.instances = [];
  vi.stubGlobal("XMLHttpRequest", MockXHR as unknown as typeof XMLHttpRequest);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const photo = (name = "photo.jpg") => new File([new Uint8Array(10)], name, { type: "image/jpeg" });

describe("handleFileSelect", () => {
  it("does nothing without a file", () => {
    const { result } = setup();
    act(() => result.current.handleFileSelect(makeChangeEvent(null), "brideImage"));
    expect(result.current.crop).toBeNull();
    expect(uploadFramedPhoto).not.toHaveBeenCalled();
  });

  it("uploads a cover straight away, framed on its faces, with no crop window", async () => {
    vi.mocked(uploadFramedPhoto).mockResolvedValue({ url: "https://cdn.example.com/cover.jpg", focus: "40% 12%" });
    const { result, updateInv, onSuccess } = setup({ inv: { splashFocus: "30% 10%" } });
    await act(async () => result.current.handleFileSelect(makeChangeEvent(photo()), "splashImage"));
    expect(updateInv).toHaveBeenCalledWith({ splashImage: "https://cdn.example.com/cover.jpg", splashFocus: "40% 12%" });
    expect(onSuccess).toHaveBeenCalledWith("Foto carregada, com os rostos à vista.");
    expect(result.current.crop).toBeNull();
    expect(result.current.uploading).toBeNull();
  });

  it("clears the old photo's focus point when no face is found in the new one", async () => {
    vi.mocked(uploadFramedPhoto).mockResolvedValue({ url: "b.jpg", focus: null });
    const { result, updateInv } = setup({ inv: { storyFocus: "30% 10%" } });
    await act(async () => result.current.handleFileSelect(makeChangeEvent(photo()), "storyImage"));
    expect(updateInv).toHaveBeenCalledWith({ storyImage: "b.jpg", storyFocus: null });
  });

  it("adds a gallery photo after the others, with its own focus point", async () => {
    vi.mocked(uploadFramedPhoto).mockResolvedValue({ url: "b.jpg", focus: "50% 8%" });
    const { result, updateInv } = setup({ inv: { galleryImages: [{ url: "a.jpg" }] } });
    await act(async () => result.current.handleFileSelect(makeChangeEvent(photo()), "gallery"));
    expect(updateInv).toHaveBeenCalledWith({ galleryImages: [{ url: "a.jpg" }, { url: "b.jpg", focus: "50% 8%" }] });
  });

  it("says why when a photo can't be uploaded, and is ready for another", async () => {
    vi.mocked(uploadFramedPhoto).mockRejectedValue(new Error("Não conseguimos abrir esta foto."));
    const { result, updateInv, onError } = setup();
    await act(async () => result.current.handleFileSelect(makeChangeEvent(photo()), "splashImage"));
    expect(onError).toHaveBeenCalledWith("Não conseguimos abrir esta foto.");
    expect(updateInv).not.toHaveBeenCalled();
    expect(result.current.uploading).toBeNull();
  });
});

describe("the couple's square photos", () => {
  const img = { naturalWidth: 800, naturalHeight: 1600, src: "blob:photo" } as HTMLImageElement;
  beforeEach(() => {
    vi.stubGlobal("URL", Object.assign(URL, { revokeObjectURL: vi.fn() }));
    vi.mocked(openPhoto).mockResolvedValue(img);
    vi.mocked(findFaces).mockResolvedValue([{ x: 0.4, y: 0.1, width: 0.2, height: 0.1 }]);
    vi.mocked(drawPhoto).mockReturnValue(document.createElement("canvas"));
  });
  const open = async (options?: Parameters<typeof setup>[0]) => {
    const hook = setup(options);
    await act(async () => hook.result.current.handleFileSelect(makeChangeEvent(photo("noiva.heic")), "brideImage"));
    return hook;
  };

  it("open the crop window already moved to the face", async () => {
    const { result } = await open();
    expect(result.current.crop).toMatchObject({ field: "brideImage", framing: false });
    expect(result.current.crop!.offset.y).toBeGreaterThan(0);
  });

  it("can't be dragged out of the box", async () => {
    const { result } = await open();
    act(() => result.current.moveCrop(1, { x: 500, y: 5000 }));
    expect(result.current.crop!.offset).toEqual({ x: 0, y: 160 });
  });

  it("are uploaded as framed, then the window closes", async () => {
    vi.mocked(uploadCanvas).mockResolvedValue("https://cdn.example.com/noiva.jpg");
    const { result, updateInv } = await open({ inv: { brideFocus: "10% 10%" } });
    act(() => result.current.moveCrop(2, { x: 10, y: 20 }));
    await act(async () => result.current.saveCrop());
    expect(drawPhoto).toHaveBeenCalledWith(img, "brideImage", 2, { x: 10, y: 20 });
    expect(updateInv).toHaveBeenCalledWith({ brideImage: "https://cdn.example.com/noiva.jpg", brideFocus: null });
    expect(result.current.crop).toBeNull();
  });

  it("stay in the window when the upload fails, to try again", async () => {
    vi.mocked(uploadCanvas).mockRejectedValue(new Error("Erro de rede"));
    const { result, onError } = await open();
    await act(async () => result.current.saveCrop());
    expect(onError).toHaveBeenCalledWith("Erro de rede");
    expect(result.current.crop).not.toBeNull();
    expect(result.current.uploading).toBeNull();
  });
});

describe("uploadWithProgress", () => {
  it("resolves with the returned url and reports progress along the way", async () => {
    const { result } = setup();
    const file = new File([new Uint8Array(10)], "x.jpg", { type: "image/jpeg" });

    let promise!: Promise<{ url: string }>;
    act(() => {
      promise = result.current.uploadWithProgress(file);
    });
    const xhr = MockXHR.instances[0];

    act(() => xhr.upload.onprogress?.({ lengthComputable: true, loaded: 50, total: 100 }));
    expect(result.current.uploadProgress).toBe(50);

    act(() => xhr.respond(200, { url: "https://cdn.example.com/x.jpg" }));
    await expect(promise).resolves.toEqual({ url: "https://cdn.example.com/x.jpg" });
  });

  it("rejects with the server's error message on a non-2xx response", async () => {
    const { result } = setup();
    const file = new File([new Uint8Array(10)], "x.jpg", { type: "image/jpeg" });

    let promise!: Promise<unknown>;
    act(() => {
      promise = result.current.uploadWithProgress(file);
    });
    act(() => MockXHR.instances[0].respond(413, { error: "Ficheiro demasiado grande" }));
    await expect(promise).rejects.toThrow("Ficheiro demasiado grande");
  });

  it("rejects on a network error", async () => {
    const { result } = setup();
    const file = new File([new Uint8Array(10)], "x.jpg", { type: "image/jpeg" });

    let promise!: Promise<unknown>;
    act(() => {
      promise = result.current.uploadWithProgress(file);
    });
    act(() => MockXHR.instances[0].onerror?.());
    await expect(promise).rejects.toThrow(/internet/);
  });
});

describe("handleAudioUpload", () => {
  it("does nothing without an invitation", async () => {
    const { result } = setup({ inv: null });
    const file = new File([new Uint8Array(10)], "song.mp3", { type: "audio/mpeg" });
    await act(() => result.current.handleAudioUpload(makeChangeEvent(file), "musicUrl"));
    expect(MockXHR.instances).toHaveLength(0);
  });

  it("uploads the file, updates the invitation, and reports success", async () => {
    const { result, updateInv, onSuccess } = setup();
    const file = new File([new Uint8Array(10)], "song.mp3", { type: "audio/mpeg" });

    let pending!: Promise<void>;
    act(() => {
      pending = result.current.handleAudioUpload(makeChangeEvent(file), "musicUrl");
    });
    expect(result.current.uploading).toBe("musicUrl");

    act(() => MockXHR.instances[0].respond(200, { url: "https://cdn.example.com/song.mp3" }));
    await act(async () => { await pending; });

    expect(updateInv).toHaveBeenCalledWith({ musicUrl: "https://cdn.example.com/song.mp3" });
    expect(onSuccess).toHaveBeenCalledWith("Upload concluído!");
    expect(result.current.uploading).toBeNull();
    expect(result.current.uploadProgress).toBeNull();
  });

  it("reports the error and still resets upload state on failure", async () => {
    const { result, onError, updateInv } = setup();
    const file = new File([new Uint8Array(10)], "song.mp3", { type: "audio/mpeg" });

    let pending!: Promise<void>;
    act(() => {
      pending = result.current.handleAudioUpload(makeChangeEvent(file), "musicUrl");
    });
    act(() => MockXHR.instances[0].respond(500, { error: "Erro no servidor" }));
    await act(async () => { await pending; });

    expect(updateInv).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledWith("Erro no servidor");
    expect(result.current.uploading).toBeNull();
  });
});

describe("removeGalleryImage", () => {
  it("does nothing without an invitation", () => {
    const { result, setConfirmModal } = setup({ inv: null });
    result.current.removeGalleryImage(0);
    expect(setConfirmModal).not.toHaveBeenCalled();
  });

  it("opens a confirm modal whose onConfirm splices out the image", () => {
    const { result, setConfirmModal, updateInv } = setup({ inv: { galleryImages: [{ url: "a.jpg" }, { url: "b.jpg" }, { url: "c.jpg" }] } });
    result.current.removeGalleryImage(1);
    const modal = setConfirmModal.mock.calls[0][0] as ConfirmModalState;
    act(() => modal.onConfirm());
    expect(updateInv).toHaveBeenCalledWith({ galleryImages: [{ url: "a.jpg" }, { url: "c.jpg" }] });
  });
});

describe("updateGalleryCaption", () => {
  it("does nothing without an invitation", () => {
    const { result, updateInv } = setup({ inv: null });
    result.current.updateGalleryCaption(0, "New caption");
    expect(updateInv).not.toHaveBeenCalled();
  });

  it("does nothing when the index is out of range", () => {
    const { result, updateInv } = setup({ inv: { galleryImages: [{ url: "a.jpg" }] } });
    result.current.updateGalleryCaption(5, "New caption");
    expect(updateInv).not.toHaveBeenCalled();
  });

  it("sets the caption on the image at the given index, leaving others untouched", () => {
    const { result, updateInv } = setup({ inv: { galleryImages: [{ url: "a.jpg", caption: "old" }, { url: "b.jpg" }] } });
    result.current.updateGalleryCaption(1, "Our first dance");
    expect(updateInv).toHaveBeenCalledWith({
      galleryImages: [{ url: "a.jpg", caption: "old" }, { url: "b.jpg", caption: "Our first dance" }],
    });
  });
});
