/** "1 visualização", "4 visualizações": how often a guest opened their invitation. */
export const viewsLabel = (n?: number | null) => (n === 1 ? "1 visualização" : `${n ?? 0} visualizações`);
