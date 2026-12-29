/**
 * A photo from the owner's phone to the invitation: opened, resized to a JPEG,
 * framed on the faces in it and uploaded.
 */
import { cropFrame, placeInFrame } from "@/lib/crop-frame";
import { findFaces } from "@/lib/face-detect";
import { focusOnFaces } from "@/lib/photo-framing";
import { uploadWithProgress } from "@/lib/upload";

/** Opens a chosen photo. Its `src` is a blob: URL: revoke it when done. */
export async function openPhoto(file: File): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = URL.createObjectURL(file);
  try {
    await img.decode();
  } catch {
    URL.revokeObjectURL(img.src);
    throw new Error("Não conseguimos abrir esta foto. Escolha outra, em JPG ou PNG.");
  }
  return img;
}

/** The photo as it's saved for this field (crop-frame.ts), at this zoom and offset in its preview box. */
export function drawPhoto(img: HTMLImageElement, field: string, scale = 1, offset = { x: 0, y: 0 }): HTMLCanvasElement {
  const frame = cropFrame(field, img.naturalWidth, img.naturalHeight);
  const canvas = document.createElement("canvas");
  canvas.width = frame.outWidth;
  canvas.height = frame.outHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Não foi possível preparar a foto.");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const { x, y, width, height } = placeInFrame(img.naturalWidth, img.naturalHeight, canvas.width, canvas.height, scale, offset, canvas.width / frame.boxWidth);
  ctx.drawImage(img, x, y, width, height);
  return canvas;
}

/** Uploads what was drawn. Always named .jpg, which it is, whatever the original was (a .heic name would be refused). */
export async function uploadCanvas(canvas: HTMLCanvasElement, name: string, onProgress?: (percent: number) => void): Promise<string> {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  if (!blob) throw new Error("Não foi possível preparar a foto.");
  const file = new File([blob], `${name.replace(/\.[^.]*$/, "") || "foto"}.jpg`, { type: "image/jpeg" });
  return (await uploadWithProgress(file, onProgress)).url;
}

/** Uploads a photo that keeps its own shape, with the focus point that keeps its faces in view (null: none found). */
export async function uploadFramedPhoto(file: File, field: string, onProgress?: (percent: number) => void): Promise<{ url: string; focus: string | null }> {
  const img = await openPhoto(file);
  try {
    const canvas = drawPhoto(img, field);
    const [url, faces] = await Promise.all([uploadCanvas(canvas, file.name, onProgress), findFaces(canvas)]);
    return { url, focus: focusOnFaces(faces) };
  } finally {
    URL.revokeObjectURL(img.src);
  }
}
