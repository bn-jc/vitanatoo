import { useEffect, useState } from "react";
import { saveInvitation, type Invitation } from "@/lib/invitations";
import { validateName } from "@/lib/validation";

interface UseSettingsAutosaveParams {
  inv: Invitation | null;
  isDirty: boolean;
  markClean: (saved: Invitation) => void;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

function refreshPreviewIframe() {
  const iframe = document.getElementById("preview-iframe") as HTMLIFrameElement | null;
  if (iframe) iframe.src = iframe.src;
}

/**
 * Debounced auto-save (1.5s after the last edit, skipped while name fields
 * are invalid) plus the manual "Save" button's handler. Both share the same
 * validation and "mark the in-memory copy clean" bookkeeping.
 */
export function useSettingsAutosave({ inv, isDirty, markClean, onSuccess, onError }: UseSettingsAutosaveParams) {
  const [loading, setLoading] = useState(false);
  const [saveMsg, setSaveMsg] = useState(false);
  const [autoSaveStatus, setAutoSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");

  useEffect(() => {
    if (!isDirty || !inv) return;

    const bnErr = validateName(inv.brideName || "", true);
    const gnErr = validateName(inv.groomName || "", true);
    const bmErr = inv.brideMother ? validateName(inv.brideMother) : null;
    const bfErr = inv.brideFather ? validateName(inv.brideFather) : null;
    const gmErr = inv.groomMother ? validateName(inv.groomMother) : null;
    const gfErr = inv.groomFather ? validateName(inv.groomFather) : null;

    if (bnErr || gnErr || bmErr || bfErr || gmErr || gfErr) {
      return;
    }

    const timer = setTimeout(async () => {
      setAutoSaveStatus("saving");
      try {
        await saveInvitation(inv);
        markClean(inv);
        setAutoSaveStatus("saved");
        refreshPreviewIframe();
        setTimeout(() => setAutoSaveStatus("idle"), 2000);
      } catch (err) {
        console.error("Auto save failed", err);
        setAutoSaveStatus("error");
      }
    }, 1500);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inv, isDirty]);

  const handleSave = async () => {
    if (!inv) return;

    const bnErr = validateName(inv.brideName || "", true);
    const gnErr = validateName(inv.groomName || "", true);
    if (bnErr || gnErr) {
      onError(`Erro nos nomes dos noivos: ${[bnErr && `Nome da Noiva: ${bnErr}`, gnErr && `Nome do Noivo: ${gnErr}`].filter(Boolean).join(" · ")}`);
      return;
    }

    const bmErr = inv.brideMother ? validateName(inv.brideMother) : null;
    const bfErr = inv.brideFather ? validateName(inv.brideFather) : null;
    const gmErr = inv.groomMother ? validateName(inv.groomMother) : null;
    const gfErr = inv.groomFather ? validateName(inv.groomFather) : null;

    if (bmErr || bfErr || gmErr || gfErr) {
      onError("Erro nos nomes dos pais dos noivos. Todos os nomes preenchidos devem ter pelo menos 2 caracteres.");
      return;
    }

    setLoading(true);
    try {
      const updated = await saveInvitation(inv);
      if (!updated) {
        throw new Error("Não foi possível guardar as alterações. Por favor, tente novamente.");
      }
      onSuccess("Alterações guardadas com sucesso!");
      setSaveMsg(true);
      markClean(inv);
      refreshPreviewIframe();
      setTimeout(() => setSaveMsg(false), 2000);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Erro ao salvar convite");
    } finally {
      setLoading(false);
    }
  };

  return { loading, saveMsg, setSaveMsg, autoSaveStatus, handleSave };
}
