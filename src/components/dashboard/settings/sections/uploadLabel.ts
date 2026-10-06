/** "Carregando… 40%" / "Carregando foto 2 de 5 (40%)" for an upload in progress. */
export function uploadLabel(field: string, progress: number | null, fileIndex: number, totalFiles: number): string {
  if (progress === null) return "A carregar...";
  if (field === "gallery" && totalFiles > 1) return `Carregando foto ${fileIndex} de ${totalFiles} (${progress}%)`;
  return `Carregando... ${progress}%`;
}
