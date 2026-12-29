import { useEffect, useRef, useState } from "react";
import { saveInvitation, type Invitation } from "@/lib/invitations";
import { validateName } from "@/lib/validation";
import { HONOREE_AGE_MAX, isBirthday, isHonoreeAge, isAnniversary } from "@/lib/invitation-types";

interface UseSettingsAutosaveParams {
  inv: Invitation | null;
  isDirty: boolean;
  markClean: (saved: Invitation) => void;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

export type AutoSaveStatus = "idle" | "saving" | "saved" | "error";

function refreshPreviewIframe() {
  const iframe = document.getElementById("preview-iframe") as HTMLIFrameElement | null;
  if (iframe) iframe.src = iframe.src;
}

/**
 * What's wrong with the couple's and parents' names, in plain words, or an
 * empty list when they're fine. While anything is listed, nothing is saved
 * (automatically or by hand).
 */
export function invitationNameProblems(inv: Invitation): string[] {
  const problems: string[] = [];
  if (isBirthday(inv)) {
    const err = validateName(inv.honoreeName || "", true);
    if (err) problems.push(`Nome do aniversariante: ${err}`);
    if (inv.honoreeAge != null && !isHonoreeAge(inv.honoreeAge)) {
      problems.push(`A idade deve ser um número de 1 a ${HONOREE_AGE_MAX}.`);
    }
    return problems;
  }
  if (isAnniversary(inv) && inv.honoreeAge != null && !isHonoreeAge(inv.honoreeAge)) {
    problems.push(`Os anos de casados devem ser um número de 1 a ${HONOREE_AGE_MAX}.`);
  }
  const bnErr = validateName(inv.brideName || "", true);
  const gnErr = validateName(inv.groomName || "", true);
  if (bnErr) problems.push(`${isAnniversary(inv) ? "Nome dela" : "Nome da Noiva"}: ${bnErr}`);
  if (gnErr) problems.push(`${isAnniversary(inv) ? "Nome dele" : "Nome do Noivo"}: ${gnErr}`);
  const parents = [inv.brideMother, inv.brideFather, inv.groomMother, inv.groomFather];
  if (parents.some((name) => name && validateName(name))) {
    problems.push("Os nomes dos pais preenchidos devem ter pelo menos 2 caracteres.");
  }
  return problems;
}

/**
 * Debounced auto-save (1.5s after the last edit, skipped while name fields
 * are invalid) plus the manual "Save" button's handler. Both share the same
 * validation and "mark the in-memory copy clean" bookkeeping.
 *
 * A failed save (saveInvitation() returns null rather than throwing) is
 * reported, not shown as "Guardado", and the changes stay marked unsaved so
 * the next edit or a click on the button tries again.
 */
export function useSettingsAutosave({ inv, isDirty, markClean, onSuccess, onError }: UseSettingsAutosaveParams) {
  const [loading, setLoading] = useState(false);
  const [saveMsg, setSaveMsg] = useState(false);
  const [autoSaveStatus, setAutoSaveStatus] = useState<AutoSaveStatus>("idle");
  // Only one error toast per run of failed automatic saves, not one per edit.
  const autoSaveErrorShown = useRef(false);

  useEffect(() => {
    if (!isDirty || !inv) return;
    if (invitationNameProblems(inv).length > 0) return;

    const timer = setTimeout(async () => {
      setAutoSaveStatus("saving");
      const saved = await saveInvitation(inv);
      if (!saved) {
        setAutoSaveStatus("error");
        if (!autoSaveErrorShown.current) {
          autoSaveErrorShown.current = true;
          onError("Não foi possível guardar as alterações automaticamente. Verifique a ligação à internet e carregue em \"Repetir\".");
        }
        return;
      }
      autoSaveErrorShown.current = false;
      markClean(inv);
      setAutoSaveStatus("saved");
      refreshPreviewIframe();
      setTimeout(() => setAutoSaveStatus((s) => (s === "saved" ? "idle" : s)), 2000);
    }, 1500);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inv, isDirty]);

  /** Saves now. Resolves to whether the changes were saved. */
  const handleSave = async (): Promise<boolean> => {
    if (!inv) return false;

    const problems = invitationNameProblems(inv);
    if (problems.length > 0) {
      onError(`Corrija antes de guardar: ${problems.join(" · ")}`);
      return false;
    }

    setLoading(true);
    try {
      const updated = await saveInvitation(inv);
      if (!updated) {
        onError("Não foi possível guardar as alterações. Verifique a ligação à internet e tente novamente.");
        setAutoSaveStatus("error");
        return false;
      }
      autoSaveErrorShown.current = false;
      setAutoSaveStatus("idle");
      onSuccess("Alterações guardadas com sucesso!");
      setSaveMsg(true);
      markClean(inv);
      refreshPreviewIframe();
      setTimeout(() => setSaveMsg(false), 2000);
      return true;
    } finally {
      setLoading(false);
    }
  };

  return { loading, saveMsg, setSaveMsg, autoSaveStatus, handleSave };
}
