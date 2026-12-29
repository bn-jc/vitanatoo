import { useEffect, useRef, useState } from "react";
import type { Invitation } from "@/lib/invitations";
import type { ConfirmModalState } from "@/components/ui/ConfirmModal";
import { uploadWithProgress as uploadFile } from "@/lib/upload";
import { PORTRAIT_BOX, keepsOwnShape } from "@/lib/crop-frame";
import { PHOTO_FOCUS_FIELDS } from "@/lib/cover-focus";
import { findFaces, warmFaceDetector } from "@/lib/face-detect";
import { clampOffset, framePortrait } from "@/lib/photo-framing";
import { drawPhoto, openPhoto, uploadCanvas, uploadFramedPhoto } from "@/lib/photo-upload";

/** The couple's photo being cut to its square, in the crop window. */
export interface PhotoCrop {
  field: string;
  img: HTMLImageElement;
  name: string;
  /** Finding the face, to start framed on it. */
  framing: boolean;
  scale: number;
  /** In px of the full-size preview box (crop-frame.ts). */
  offset: { x: number; y: number };
}

const message = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);

interface UseImageUploadParams {
  inv: Invitation | null;
  updateInv: (updates: Partial<Invitation>) => void;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
  setConfirmModal: (modal: ConfirmModalState | null) => void;
}

export function useImageUpload({ inv, updateInv, onSuccess, onError, setConfirmModal }: UseImageUploadParams) {
  // Upload states
  const [uploading, setUploading] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadFileIndex, setUploadFileIndex] = useState<number>(0);
  const [uploadTotalFiles, setUploadTotalFiles] = useState<number>(0);

  const [crop, setCrop] = useState<PhotoCrop | null>(null);

  // Uploads take a while: what's added at the end goes onto the invitation as it is by then.
  const latest = useRef(inv);
  useEffect(() => { latest.current = inv; }, [inv]);

  // Tapping any photo field (its label clicks the input) gets the face finder ready while they choose.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.target instanceof HTMLInputElement && e.target.type === "file" && e.target.accept.startsWith("image")) warmFaceDetector();
    };
    window.addEventListener("click", onClick);
    return () => window.removeEventListener("click", onClick);
  }, []);

  const idle = () => {
    setUploading(null);
    setUploadProgress(null);
    setUploadFileIndex(0);
    setUploadTotalFiles(0);
  };

  const savePhoto = (field: string, url: string, focus: string | null) => {
    if (field === "gallery") {
      updateInv({ galleryImages: [...(latest.current?.galleryImages || []), focus ? { url, focus } : { url }] });
    } else {
      // The old focus point was for the old photo.
      const focusField = PHOTO_FOCUS_FIELDS[field as keyof typeof PHOTO_FOCUS_FIELDS];
      updateInv({ [field]: url, ...(focusField ? { [focusField]: focus } : {}) });
    }
  };

  /** Photos that keep their shape go straight up, framed on their faces. */
  const uploadPhotos = async (files: File[], field: string) => {
    setUploading(field);
    setUploadTotalFiles(files.length);
    let done = 0, framed = 0;
    for (const [i, file] of files.entries()) {
      setUploadProgress(0);
      setUploadFileIndex(i + 1);
      try {
        const { url, focus } = await uploadFramedPhoto(file, field, setUploadProgress);
        savePhoto(field, url, focus);
        done++;
        if (focus) framed++;
      } catch (err) {
        onError(message(err, "Erro ao carregar a foto."));
      }
    }
    idle();
    if (done) onSuccess(`${done === 1 ? "Foto carregada" : `${done} fotos carregadas`}${framed ? ", com os rostos à vista." : "."}`);
  };

  /** The couple's photos are cut square: opens the crop window, already framed on the face. */
  const openCrop = async (file: File, field: string) => {
    let img: HTMLImageElement;
    try {
      img = await openPhoto(file);
    } catch (err) {
      onError(message(err, "Erro ao abrir a foto."));
      return;
    }
    setCrop({ field, img, name: file.name, framing: true, scale: 1, offset: { x: 0, y: 0 } });
    const framed = framePortrait({ width: img.naturalWidth, height: img.naturalHeight }, PORTRAIT_BOX, await findFaces(img));
    // Unless it was closed, or moved by hand meanwhile.
    setCrop((c) => (c?.img === img && c.framing ? { ...c, ...framed, framing: false } : c));
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>, field: string) => {
    const files = Array.from(e.target.files ?? []);
    // So choosing the same photo again counts as a choice.
    e.target.value = "";
    if (!files.length || !inv || uploading) return;
    if (keepsOwnShape(field)) void uploadPhotos(field === "gallery" ? files : files.slice(0, 1), field);
    else void openCrop(files[0], field);
  };

  /** Moves or zooms the photo in the crop window; it always fills the box. */
  const moveCrop = (scale: number, offset: { x: number; y: number }) =>
    setCrop((c) => c && {
      ...c, framing: false, scale,
      offset: clampOffset({ width: c.img.naturalWidth, height: c.img.naturalHeight }, PORTRAIT_BOX, scale, offset),
    });

  const closeCrop = () => {
    if (crop) URL.revokeObjectURL(crop.img.src);
    setCrop(null);
  };

  const saveCrop = async () => {
    if (!crop || uploading) return;
    setUploading(crop.field);
    setUploadProgress(0);
    setUploadFileIndex(1);
    setUploadTotalFiles(1);
    try {
      savePhoto(crop.field, await uploadCanvas(drawPhoto(crop.img, crop.field, crop.scale, crop.offset), crop.name, setUploadProgress), null);
      closeCrop();
      onSuccess("Foto carregada.");
    } catch (err) {
      // The window stays open, to try again.
      onError(message(err, "Erro ao carregar a foto."));
    } finally {
      idle();
    }
  };

  const uploadWithProgress = (file: File) => uploadFile(file, setUploadProgress);

  /** Uploads a file that isn't a photo (audio), as it is. */
  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>, field: string) => {
    if (!inv) return;
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    setUploading(field);
    setUploadProgress(0);
    setUploadFileIndex(1);
    setUploadTotalFiles(1);
    try {
      const data = await uploadWithProgress(file);
      if (data.url) {
        updateInv({ [field]: data.url });
        onSuccess("Upload concluído!");
      }
    } catch (err) {
      onError(message(err, "Erro ao carregar ficheiro de áudio"));
    } finally {
      idle();
    }
  };

  const removeGalleryImage = (idx: number) => {
    if (!inv) return;
    setConfirmModal({
      show: true,
      title: "Remover Foto",
      description: "Tem a certeza que deseja remover esta foto da galeria?",
      onConfirm: () => {
        const newImages = [...inv.galleryImages];
        newImages.splice(idx, 1);
        updateInv({ galleryImages: newImages });
      }
    });
  };

  const updateGalleryCaption = (idx: number, caption: string) => {
    if (!inv) return;
    const newImages = [...inv.galleryImages];
    if (!newImages[idx]) return;
    newImages[idx] = { ...newImages[idx], caption };
    updateInv({ galleryImages: newImages });
  };

  return {
    uploading, setUploading,
    uploadProgress, setUploadProgress,
    uploadFileIndex, setUploadFileIndex,
    uploadTotalFiles, setUploadTotalFiles,
    crop, moveCrop, closeCrop, saveCrop,
    handleFileSelect,
    uploadWithProgress,
    handleAudioUpload,
    removeGalleryImage,
    updateGalleryCaption,
  };
}
