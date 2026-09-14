import { useState } from "react";
import type { Invitation } from "@/lib/invitations";
import type { ConfirmModalState } from "@/components/ui/ConfirmModal";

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

  // Cropping states
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);
  const [cropOriginalFile, setCropOriginalFile] = useState<File | null>(null);
  const [cropField, setCropField] = useState<string | null>(null);
  const [cropScale, setCropScale] = useState<number>(1);
  const [cropOffset, setCropOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Image upload helpers
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>, field: string) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const file = files[0];

    if (field === "gallery") {
      const currentCount = (inv?.galleryImages || []).length;
      // Tier-based gallery limit: tier1=4, tier2=8, tier3=unlimited (ceiling 20)
      const galleryLimit =
        inv?.tier === "tier1" ? 4 :
        inv?.tier === "tier2" ? 8 : 20;
      if (currentCount >= galleryLimit) {
        onError(`O seu plano permite no máximo ${galleryLimit} fotos na galeria.`);
        return;
      }
    }

    setCropOriginalFile(file);
    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setCropImageSrc(event.target.result as string);
        setCropField(field);
        setCropScale(1);
        setCropOffset({ x: 0, y: 0 });
      }
    };
    reader.readAsDataURL(file);
  };

  const uploadWithProgress = (file: File): Promise<any> => {
    return new Promise((resolve, reject) => {
      try {
        const formData = new FormData();
        formData.append("file", file);

        const xhr = new XMLHttpRequest();
        xhr.open("POST", "/api/upload", true);

        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            const percentComplete = Math.round((event.loaded / event.total) * 100);
            setUploadProgress(percentComplete);
          }
        };

        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              const data = JSON.parse(xhr.responseText);
              resolve({ url: data.url });
            } catch {
              reject(new Error("Erro ao processar resposta do servidor."));
            }
          } else {
            try {
              const data = JSON.parse(xhr.responseText);
              reject(new Error(data.error || `Upload falhou com status: ${xhr.status}`));
            } catch {
              reject(new Error(`Upload falhou com status: ${xhr.status}`));
            }
          }
        };

        xhr.onerror = () => reject(new Error("Erro de rede durante o upload. Por favor, verifique a sua ligação."));
        xhr.send(formData);
      } catch (err: any) {
        reject(err);
      }
    });
  };

  /**
   * handleAudioUpload — direct upload path for non-image files (audio).
   * Does NOT open the crop modal and does NOT compress the file.
   * For images, always use handleFileSelect instead (opens crop).
   */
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
    } catch (err: any) {
      onError(err.message || "Erro ao carregar ficheiro de áudio");
    } finally {
      setUploading(null);
      setUploadProgress(null);
      setUploadFileIndex(0);
      setUploadTotalFiles(0);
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

  const handleCropAndUpload = async () => {
    if (!cropImageSrc || !cropField || !cropOriginalFile || !inv) return;

    setUploading(cropField);
    setUploadProgress(0);
    setUploadFileIndex(1);
    setUploadTotalFiles(1);

    const img = new Image();
    img.src = cropImageSrc;
    img.onload = async () => {
      try {
        const canvas = document.createElement("canvas");
        const targetWidth = cropField === "splashImage" ? 1200 : 600;
        const targetHeight = cropField === "splashImage" ? 600 : 600;

        canvas.width = targetWidth;
        canvas.height = targetHeight;

        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Could not get 2d canvas context");

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, targetWidth, targetHeight);

        const imgWidth = img.width;
        const imgHeight = img.height;
        const imgAspect = imgWidth / imgHeight;
        const targetAspect = targetWidth / targetHeight;

        let renderWidth = targetWidth;
        let renderHeight = targetHeight;

        if (imgAspect > targetAspect) {
          renderWidth = targetHeight * imgAspect;
        } else {
          renderHeight = targetWidth / imgAspect;
        }

        renderWidth *= cropScale;
        renderHeight *= cropScale;

        const x = (targetWidth - renderWidth) / 2 + cropOffset.x;
        const y = (targetHeight - renderHeight) / 2 + cropOffset.y;

        ctx.drawImage(img, x, y, renderWidth, renderHeight);

        canvas.toBlob(async (blob) => {
          if (!blob) {
            onError("Erro ao gerar o recorte.");
            setUploading(null);
            return;
          }

          const croppedFile = new File([blob], cropOriginalFile.name, {
            type: "image/jpeg",
            lastModified: Date.now()
          });

          try {
            const data = await uploadWithProgress(croppedFile);
            if (data.url) {
              if (cropField === "gallery") {
                updateInv({ galleryImages: [...(inv.galleryImages || []), { url: data.url }] });
              } else {
                updateInv({ [cropField]: data.url });
              }
              onSuccess("Foto recortada e carregada com sucesso!");
            }
          } catch (err: any) {
            onError(err.message || "Erro no upload do recorte.");
          } finally {
            setUploading(null);
            setUploadProgress(null);
            setUploadFileIndex(0);
            setUploadTotalFiles(0);
            setCropImageSrc(null);
            setCropOriginalFile(null);
            setCropField(null);
          }
        }, "image/jpeg", 0.85);

      } catch (err: any) {
        onError(err.message || "Erro ao processar imagem.");
        setUploading(null);
      }
    };
  };

  const handleStart = (clientX: number, clientY: number) => {
    setIsDragging(true);
    setDragStart({ x: clientX - cropOffset.x, y: clientY - cropOffset.y });
  };

  const handleMove = (clientX: number, clientY: number) => {
    if (!isDragging) return;
    setCropOffset({
      x: clientX - dragStart.x,
      y: clientY - dragStart.y
    });
  };

  const handleEnd = () => {
    setIsDragging(false);
  };

  return {
    uploading, setUploading,
    uploadProgress, setUploadProgress,
    uploadFileIndex, setUploadFileIndex,
    uploadTotalFiles, setUploadTotalFiles,
    cropImageSrc, setCropImageSrc,
    cropOriginalFile, setCropOriginalFile,
    cropField, setCropField,
    cropScale, setCropScale,
    cropOffset, setCropOffset,
    isDragging, setIsDragging,
    dragStart, setDragStart,
    handleFileSelect,
    uploadWithProgress,
    handleAudioUpload,
    removeGalleryImage,
    updateGalleryCaption,
    handleCropAndUpload,
    handleStart,
    handleMove,
    handleEnd,
  };
}
