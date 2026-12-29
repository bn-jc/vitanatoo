/**
 * Finds the faces in a photo, in the owner's own browser: the photo goes to no
 * outside service. The detector and its model (public/face-model, 190 KB) load
 * only once someone goes to choose a photo. Never fails: with no face, an old phone or a
 * slow connection it answers [], and the photo sits where photos do by default.
 */
import type { FaceBox } from "@/lib/photo-framing";

const TIME_LIMIT = 15_000;
/** Read twice: large faces are found at the first size, small ones at the second. */
const SIZES = [416, 608];

type FaceApi = typeof import("@vladmandic/face-api/dist/face-api.esm.js");
let loading: Promise<FaceApi> | null = null;

function loadDetector(): Promise<FaceApi> {
  loading ??= (async () => {
    const api = await import("@vladmandic/face-api/dist/face-api.esm.js");
    const tf = api.tf as unknown as { setBackend(name: string): Promise<boolean>; ready(): Promise<void> };
    // On the processor alone it takes many seconds: go without instead.
    if (!(await tf.setBackend("webgl"))) throw new Error("no WebGL");
    await tf.ready();
    await api.nets.tinyFaceDetector.loadFromUri("/face-model");
    return api;
  })();
  // A failed download is tried again with the next photo.
  loading.catch(() => { loading = null; });
  return loading;
}

/** Starts loading the detector while the photo is still being chosen, so it's ready when it's needed. */
export function warmFaceDetector() {
  void loadDetector().catch(() => {});
}

export async function findFaces(photo: HTMLCanvasElement | HTMLImageElement): Promise<FaceBox[]> {
  const width = photo instanceof HTMLImageElement ? photo.naturalWidth : photo.width;
  const height = photo instanceof HTMLImageElement ? photo.naturalHeight : photo.height;
  if (!width || !height) return [];
  // What was found by the time limit counts, even with a size still to go.
  const faces: FaceBox[] = [];
  const find = async () => {
    const api = await loadDetector();
    for (const inputSize of SIZES) {
      const found = await api.detectAllFaces(photo, new api.TinyFaceDetectorOptions({ inputSize, scoreThreshold: 0.4 }));
      faces.push(...found.map(({ box }) => ({ x: box.x / width, y: box.y / height, width: box.width / width, height: box.height / height })));
    }
  };
  let timer: ReturnType<typeof setTimeout> | undefined;
  const giveUp = new Promise<void>((resolve) => { timer = setTimeout(resolve, TIME_LIMIT); });
  try {
    await Promise.race([find(), giveUp]);
  } catch {
    // No detector here: the photo keeps its default position.
  } finally {
    clearTimeout(timer);
  }
  return [...faces];
}
