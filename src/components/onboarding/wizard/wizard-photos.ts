/** The photos picked in the wizard's Visual step and the role each plays on the invitation. */
export type PhotoRole = "bride" | "groom" | "splash" | "gallery" | "video";
export interface PhotoItem {
  url: string;
  role: PhotoRole | null;
  type: "image" | "video";
}

export const MAX_WIZARD_PHOTOS = 10;
/** How many photos the wizard recommends uploading. */
export const RECOMMENDED_PHOTOS = 4;

/** The role buttons on each photo, and their short labels. */
export const ASSIGNABLE_ROLES: PhotoRole[] = ["bride", "groom", "splash", "gallery"];
export const ROLE_BUTTON_LABEL: Record<PhotoRole, string> = { bride: "Noiva", groom: "Noivo", splash: "Capa", gallery: "Par", video: "Vídeo" };
export const ROLE_SUMMARY_LABEL: Record<PhotoRole, string> = { splash: "Capa", bride: "Noiva", groom: "Noivo", video: "Vídeo", gallery: "O Casal" };

export const rolePhotoUrl = (photos: PhotoItem[], role: PhotoRole) => photos.find(p => p.role === role)?.url || "";

/** The gallery: the photo of the couple first, then every photo given no role, so none uploaded is lost. */
export const galleryPhotos = (photos: PhotoItem[]) =>
  photos
    .filter(p => p.type === "image" && (p.role === "gallery" || p.role === null))
    .sort((a, b) => Number(b.role === "gallery") - Number(a.role === "gallery"))
    .map(({ url }) => ({ url }));

/** Gives `role` to photo `index`, taking it from whichever photo had it. */
export function withRole(photos: PhotoItem[], index: number, role: PhotoRole): PhotoItem[] {
  return photos.map((p, i) => (i === index ? { ...p, role } : p.role === role ? { ...p, role: null } : p));
}

export interface PhotoProgress {
  uploadedCount: number;
  hasSplash: boolean;
  hasBride: boolean;
  hasGroom: boolean;
  progressPct: number;
  nextStepIcon: string;
  nextStepMsg: string;
}

/**
 * How far the photos are: 4 tasks — (1) upload the recommended 4,
 * (2) a cover, (3) the bride, (4) the groom — and what to do next.
 */
export function photoProgress(photos: PhotoItem[]): PhotoProgress {
  const hasBride = photos.some(p => p.role === "bride");
  const hasGroom = photos.some(p => p.role === "groom");
  const hasSplash = photos.some(p => p.role === "splash");

  const uploadedCount = photos.length;
  const missingUploads = RECOMMENDED_PHOTOS - uploadedCount;

  const assignedCount = (hasBride ? 1 : 0) + (hasGroom ? 1 : 0) + (hasSplash ? 1 : 0);
  const progressPct = Math.round(((Math.min(uploadedCount, RECOMMENDED_PHOTOS) / RECOMMENDED_PHOTOS + (hasSplash ? 1 : 0) + (hasBride ? 1 : 0) + (hasGroom ? 1 : 0)) / 4) * 100);

  let nextStepMsg: string;
  let nextStepIcon = "👉";

  if (uploadedCount < RECOMMENDED_PHOTOS) {
    nextStepIcon = "📸";
    nextStepMsg = uploadedCount === 0
      ? "Passo 1: Carregue pelo menos 4 fotos (opcional, mas recomendado). Clique no botão pontilhado abaixo."
      : `Passo 1: Carregue mais ${missingUploads} ${missingUploads === 1 ? "foto" : "fotos"} (carregou ${uploadedCount} de 4 fotos recomendadas).`;
  } else if (assignedCount < 3) {
    const missing = [];
    if (!hasSplash) missing.push("Capa");
    if (!hasBride) missing.push("Noiva");
    if (!hasGroom) missing.push("Noivo");
    nextStepMsg = `Passo 2: Identifique quem é quem! Atribua a função de [${missing.join(", ")}] clicando nos botões coloridos no fundo de cada imagem.`;
  } else {
    nextStepMsg = "✨ Tudo pronto! O mínimo de fotos foi carregado e todas as fotos especiais foram identificadas.";
    nextStepIcon = "🎉";
  }

  return { uploadedCount, hasSplash, hasBride, hasGroom, progressPct, nextStepIcon, nextStepMsg };
}
