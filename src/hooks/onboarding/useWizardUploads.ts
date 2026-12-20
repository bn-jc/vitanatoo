"use client";
import { useState } from "react";
import { compressImage } from "@/lib/image";
import { uploadWithProgress as uploadFile } from "@/lib/upload";
import { MAX_WIZARD_PHOTOS, withRole, type PhotoItem, type PhotoRole } from "@/components/onboarding/wizard/wizard-photos";

export interface WizardUploadState {
  /** What's uploading now, if anything. */
  uploading: "music" | "batch" | null;
  /** The current file's progress, 0–100. */
  progress: number | null;
  /** Which file of the batch is uploading (1-based), and how many there are. */
  fileIndex: number;
  totalFiles: number;
}

/**
 * The wizard's uploads: its photos (up to 10, compressed, one at a time with
 * progress) and its background music.
 */
export function useWizardUploads(onError: (message: string) => void, setMusicUrl: (url: string) => void) {
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [uploading, setUploading] = useState<"music" | "batch" | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [fileIndex, setFileIndex] = useState<number>(0);
  const [totalFiles, setTotalFiles] = useState<number>(0);

  const upload = (file: File) => uploadFile(file, setProgress);

  const uploadPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    if (photos.length >= MAX_WIZARD_PHOTOS) {
      onError("Limite máximo de 10 fotos atingido.");
      return;
    }

    const allowedCount = MAX_WIZARD_PHOTOS - photos.length;
    let filesToUpload = Array.from(files);
    if (filesToUpload.length > allowedCount) {
      onError(`Só é possível carregar até 10 fotos no total. Apenas as primeiras ${allowedCount} serão carregadas.`);
      filesToUpload = filesToUpload.slice(0, allowedCount);
    }

    setUploading("batch");
    setProgress(0);
    setFileIndex(1);
    setTotalFiles(filesToUpload.length);
    const newPhotos: PhotoItem[] = [];

    for (let i = 0; i < filesToUpload.length; i++) {
      setFileIndex(i + 1);
      setProgress(0);
      try {
        const compressedFile = await compressImage(filesToUpload[i]);
        const data = await upload(compressedFile);
        if (data.url) {
          const type = filesToUpload[i].type.startsWith("video/") ? "video" : "image";
          newPhotos.push({ url: data.url, role: null, type });
        }
      } catch (err) {
        console.error("Upload failed", err);
      }
    }

    setPhotos(prev => [...prev, ...newPhotos]);
    setUploading(null);
    setProgress(null);
    setFileIndex(0);
    setTotalFiles(0);
  };

  const uploadMusic = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading("music");
    setProgress(0);
    try {
      const data = await upload(file);
      if (data.url) setMusicUrl(data.url);
    } catch (err) {
      console.error("Upload failed", err);
    } finally {
      setUploading(null);
      setProgress(null);
    }
  };

  const assignRole = (photoIndex: number, role: PhotoRole) => setPhotos(prev => withRole(prev, photoIndex, role));
  const removePhoto = (index: number) => setPhotos(prev => prev.filter((_, i) => i !== index));

  const state: WizardUploadState = { uploading, progress, fileIndex, totalFiles };
  return { photos, state, uploadPhotos, uploadMusic, assignRole, removePhoto };
}
