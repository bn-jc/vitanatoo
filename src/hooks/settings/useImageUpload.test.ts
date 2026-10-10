import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { useImageUpload } from "./useImageUpload";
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

describe("handleFileSelect", () => {
  it("does nothing when no file is chosen", () => {
    const { result } = setup();
    act(() => result.current.handleFileSelect(makeChangeEvent(null), "heroImage"));
    expect(result.current.cropImageSrc).toBeNull();
  });

  it("reads the file and opens the crop step for a non-gallery field", async () => {
    const { result } = setup();
    const file = new File([new Uint8Array(10)], "photo.jpg", { type: "image/jpeg" });
    act(() => result.current.handleFileSelect(makeChangeEvent(file), "heroImage"));

    await waitFor(() => expect(result.current.cropImageSrc).not.toBeNull());
    expect(result.current.cropField).toBe("heroImage");
    expect(result.current.cropScale).toBe(1);
    expect(result.current.cropOffset).toEqual({ x: 0, y: 0 });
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
    await expect(promise).rejects.toThrow(/rede/);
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

describe("drag handlers (handleStart/handleMove/handleEnd)", () => {
  it("handleStart begins dragging and anchors dragStart relative to the current offset", () => {
    const { result } = setup();
    act(() => result.current.handleStart(100, 50));
    expect(result.current.isDragging).toBe(true);
    expect(result.current.dragStart).toEqual({ x: 100, y: 50 });
  });

  it("handleMove updates the crop offset only while dragging", () => {
    const { result } = setup();
    act(() => result.current.handleMove(10, 10));
    expect(result.current.cropOffset).toEqual({ x: 0, y: 0 });

    act(() => result.current.handleStart(100, 50));
    act(() => result.current.handleMove(120, 80));
    expect(result.current.cropOffset).toEqual({ x: 20, y: 30 });
  });

  it("handleEnd stops dragging", () => {
    const { result } = setup();
    act(() => result.current.handleStart(0, 0));
    act(() => result.current.handleEnd());
    expect(result.current.isDragging).toBe(false);
  });
});

describe("handleCropAndUpload", () => {
  // getContext/toBlob are heavily overloaded DOM methods that don't infer
  // cleanly through vi.spyOn's generic — cast the handles to a plain mock fn.
  let getContextSpy: ReturnType<typeof vi.fn>;
  let toBlobSpy: ReturnType<typeof vi.fn>;
  let ImageCtor: typeof Image;

  beforeEach(() => {
    getContextSpy = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      fillStyle: "",
      fillRect: vi.fn(),
      drawImage: vi.fn(),
    } as unknown as CanvasRenderingContext2D) as unknown as ReturnType<typeof vi.fn>;

    toBlobSpy = vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(function (
      this: HTMLCanvasElement,
      cb: BlobCallback
    ) {
      cb(new Blob(["fake-image-data"], { type: "image/jpeg" }));
    }) as unknown as ReturnType<typeof vi.fn>;

    ImageCtor = global.Image;
    // jsdom's Image never actually "loads" a data/blob URL — fire onload on
    // the next microtask so handleCropAndUpload's async chain can proceed.
    class FakeImage {
      onload: (() => void) | null = null;
      width = 800;
      height = 600;
      set src(_v: string) {
        queueMicrotask(() => this.onload?.());
      }
    }
    vi.stubGlobal("Image", FakeImage as unknown as typeof Image);
  });

  afterEach(() => {
    getContextSpy.mockRestore();
    toBlobSpy.mockRestore();
    vi.stubGlobal("Image", ImageCtor);
  });

  async function primeCropState(result: ReturnType<typeof setup>["result"], field = "heroImage") {
    const file = new File([new Uint8Array(10)], "photo.jpg", { type: "image/jpeg" });
    act(() => result.current.handleFileSelect(makeChangeEvent(file), field));
    await waitFor(() => expect(result.current.cropImageSrc).not.toBeNull());
  }

  it("does nothing if crop state is incomplete", async () => {
    const { result } = setup();
    await act(() => result.current.handleCropAndUpload());
    expect(MockXHR.instances).toHaveLength(0);
  });

  it("uploads the cropped image and updates a single-value field", async () => {
    const { result, updateInv, onSuccess } = setup();
    await primeCropState(result, "heroImage");

    act(() => { result.current.handleCropAndUpload(); });
    await waitFor(() => expect(MockXHR.instances).toHaveLength(1));
    await act(async () => {
      MockXHR.instances[0].respond(200, { url: "https://cdn.example.com/cropped.jpg" });
      await Promise.resolve();
    });

    expect(updateInv).toHaveBeenCalledWith({ heroImage: "https://cdn.example.com/cropped.jpg" });
    expect(onSuccess).toHaveBeenCalledWith("Foto recortada e carregada com sucesso!");
    expect(result.current.cropImageSrc).toBeNull();
    expect(result.current.cropField).toBeNull();
    expect(result.current.uploading).toBeNull();
  });

  it("clears the cover's focus point when a new cover photo is uploaded", async () => {
    const { result, updateInv } = setup({ inv: { splashFocus: "30% 10%" } });
    await primeCropState(result, "splashImage");

    act(() => { result.current.handleCropAndUpload(); });
    await waitFor(() => expect(MockXHR.instances).toHaveLength(1));
    await act(async () => {
      MockXHR.instances[0].respond(200, { url: "https://cdn.example.com/cover.jpg" });
      await Promise.resolve();
    });

    expect(updateInv).toHaveBeenCalledWith({ splashImage: "https://cdn.example.com/cover.jpg", splashFocus: null });
  });

  it("clears the story photo's focus point when a new story photo is uploaded", async () => {
    const { result, updateInv } = setup({ inv: { storyFocus: "30% 10%" } });
    await primeCropState(result, "storyImage");

    act(() => { result.current.handleCropAndUpload(); });
    await waitFor(() => expect(MockXHR.instances).toHaveLength(1));
    await act(async () => {
      MockXHR.instances[0].respond(200, { url: "https://cdn.example.com/story.jpg" });
      await Promise.resolve();
    });

    expect(updateInv).toHaveBeenCalledWith({ storyImage: "https://cdn.example.com/story.jpg", storyFocus: null });
  });

  it("clears a couple photo's focus point when a new one is uploaded", async () => {
    const { result, updateInv } = setup({ inv: { brideFocus: "30% 10%" } });
    await primeCropState(result, "brideImage");

    act(() => { result.current.handleCropAndUpload(); });
    await waitFor(() => expect(MockXHR.instances).toHaveLength(1));
    await act(async () => {
      MockXHR.instances[0].respond(200, { url: "https://cdn.example.com/bride.jpg" });
      await Promise.resolve();
    });

    expect(updateInv).toHaveBeenCalledWith({ brideImage: "https://cdn.example.com/bride.jpg", brideFocus: null });
  });

  it("appends to galleryImages instead of overwriting when the field is 'gallery'", async () => {
    const { result, updateInv } = setup({ inv: { galleryImages: [{ url: "existing.jpg" }] } });
    await primeCropState(result, "gallery");

    act(() => { result.current.handleCropAndUpload(); });
    await waitFor(() => expect(MockXHR.instances).toHaveLength(1));
    await act(async () => {
      MockXHR.instances[0].respond(200, { url: "https://cdn.example.com/new.jpg" });
      await Promise.resolve();
    });

    expect(updateInv).toHaveBeenCalledWith({ galleryImages: [{ url: "existing.jpg" }, { url: "https://cdn.example.com/new.jpg" }] });
  });

  it("reports an upload error and still resets crop state", async () => {
    const { result, onError } = setup();
    await primeCropState(result);

    act(() => { result.current.handleCropAndUpload(); });
    await waitFor(() => expect(MockXHR.instances).toHaveLength(1));
    await act(async () => {
      MockXHR.instances[0].respond(500, { error: "Erro no servidor" });
      await Promise.resolve();
    });

    expect(onError).toHaveBeenCalledWith("Erro no servidor");
    expect(result.current.cropImageSrc).toBeNull();
    expect(result.current.uploading).toBeNull();
  });

  it("reports a generation error and only resets `uploading` (not the rest of the crop state) when toBlob yields null", async () => {
    toBlobSpy.mockImplementation(function (this: HTMLCanvasElement, cb: BlobCallback) {
      cb(null);
    });
    const { result, onError } = setup();
    await primeCropState(result);

    await act(async () => {
      result.current.handleCropAndUpload();
      await Promise.resolve();
    });

    expect(onError).toHaveBeenCalledWith("Erro ao gerar o recorte.");
    expect(result.current.uploading).toBeNull();
    expect(result.current.cropImageSrc).not.toBeNull();
  });
});
