import { useEffect, useRef, useState } from "react";
import type { useRouter } from "next/navigation";
import { getInvitation, saveInvitation, getMessages, type Invitation, type Message as GuestMessage } from "@/lib/invitations";
import { getCurrentUser } from "@/lib/users";
import { validateName } from "@/lib/validation";

interface UseInvitationSettingsParams {
  id: string | undefined;
  router: ReturnType<typeof useRouter>;
  onSaveSuccess: (message: string) => void;
  onSaveError: (message: string) => void;
}

/**
 * Loads the invitation being edited in /dashboard/[id]/settings, auto-saves
 * it 1.5s after a dirty edit, and exposes an explicit handleSave for the
 * "Guardar" button. Owns the invitation's data-fetching and persistence so
 * SettingsLayout only has to wire it into context.
 */
export function useInvitationSettings({ id, router, onSaveSuccess, onSaveError }: UseInvitationSettingsParams) {
  const [inv, setInv] = useState<Invitation | null>(null);
  const [loading, setLoading] = useState(false);
  const [saveMsg, setSaveMsg] = useState(false);
  const [messages, setMessages] = useState<GuestMessage[]>([]);
  const initialInvRef = useRef<string | null>(null); // JSON snapshot for dirty detection
  const [isDirty, setIsDirty] = useState(false);
  const [autoSaveStatus, setAutoSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");

  // Load invitation
  useEffect(() => {
    async function load() {
      const user = await getCurrentUser();
      if (!user) {
        router.push("/login");
        return;
      }
      if (!id) return;
      const data = await getInvitation(id);
      if (!data || data.userId !== user.id) { router.push("/dashboard"); return; }

      // Ensure arrays exist
      if (!data.galleryImages) data.galleryImages = [];
      if (!data.programItems) data.programItems = [];
      if (!data.registryItems) data.registryItems = [];
      if (!data.registryAccounts) data.registryAccounts = [];

      // Sensible text defaults
      if (!data.splashIntro) data.splashIntro = "Convite de Casamento";
      if (!data.splashButton) data.splashButton = "Abrir Convite";
      if (!data.welcomeText) data.welcomeText = "Convidam vos ao";
      if (!data.eventTitle) data.eventTitle = "Casamento";
      if (!data.parentsText) data.parentsText = "Com a bênção de Deus";
      if (!data.storyTitle) data.storyTitle = "Nossa História";
      if (!data.programTitle) data.programTitle = "Programa do Dia";
      if (!data.galleryTitle) data.galleryTitle = "Galeria de Fotos";
      if (!data.messagesTitle) data.messagesTitle = "Felicitações";
      if (!data.rsvpTitle) data.rsvpTitle = "Confirmar Presença";
      if (!data.seatingTitle) data.seatingTitle = "Mapa de Mesas";
      if (!data.registryTitle) data.registryTitle = "Lista de Presentes";
      if (!data.coupleTitle) data.coupleTitle = "Dois Caminhos, Um Destino";
      if (!data.coupleSubtitle) data.coupleSubtitle = "Onde o amor se une para sempre";

      setInv(data);
      initialInvRef.current = JSON.stringify(data);
      setIsDirty(false);
      const msgs = await getMessages(id);
      setMessages(msgs);
    }
    load();
  }, [id, router]);

  // Auto-save logic (1.5s debounce)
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
        initialInvRef.current = JSON.stringify(inv);
        setIsDirty(false);
        setAutoSaveStatus("saved");
        const iframe = document.getElementById("preview-iframe") as HTMLIFrameElement;
        if (iframe) iframe.src = iframe.src;
        setTimeout(() => setAutoSaveStatus("idle"), 2000);
      } catch (err) {
        console.error("Auto save failed", err);
        setAutoSaveStatus("error");
      }
    }, 1500);

    return () => clearTimeout(timer);
  }, [inv, isDirty]);

  // State update wrapper — tracks dirty state
  const updateInv = (updates: Partial<Invitation>) => {
    setInv(prev => {
      if (!prev) return null;
      const next = { ...prev, ...updates };
      setIsDirty(initialInvRef.current !== JSON.stringify(next));
      return next;
    });
  };

  // Save mechanism
  const handleSave = async () => {
    if (!inv) return;

    const bnErr = validateName(inv.brideName || "", true);
    const gnErr = validateName(inv.groomName || "", true);
    if (bnErr || gnErr) {
      onSaveError(`Erro nos nomes dos noivos: ${[bnErr && `Nome da Noiva: ${bnErr}`, gnErr && `Nome do Noivo: ${gnErr}`].filter(Boolean).join(" · ")}`);
      return;
    }

    const bmErr = inv.brideMother ? validateName(inv.brideMother) : null;
    const bfErr = inv.brideFather ? validateName(inv.brideFather) : null;
    const gmErr = inv.groomMother ? validateName(inv.groomMother) : null;
    const gfErr = inv.groomFather ? validateName(inv.groomFather) : null;

    if (bmErr || bfErr || gmErr || gfErr) {
      onSaveError("Erro nos nomes dos pais dos noivos. Todos os nomes preenchidos devem ter pelo menos 2 caracteres.");
      return;
    }

    setLoading(true);
    try {
      const updated = await saveInvitation(inv);
      if (!updated) {
        throw new Error("Não foi possível guardar as alterações. Por favor, tente novamente.");
      }
      onSaveSuccess("Alterações guardadas com sucesso!");
      setSaveMsg(true);
      initialInvRef.current = JSON.stringify(inv);
      setIsDirty(false);

      const iframe = document.getElementById("preview-iframe") as HTMLIFrameElement;
      if (iframe) iframe.src = iframe.src;

      setTimeout(() => setSaveMsg(false), 2000);
    } catch (err: any) {
      onSaveError(err.message || "Erro ao salvar convite");
    } finally {
      setLoading(false);
    }
  };

  return {
    inv, setInv, updateInv, loading, saveMsg, setSaveMsg,
    messages, setMessages, isDirty, autoSaveStatus, handleSave,
  };
}
