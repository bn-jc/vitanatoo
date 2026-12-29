import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { useSettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";

/**
 * For a link out of the settings: changes the auto-save hasn't sent yet are
 * saved first; if that can't happen (a name to fix, no connection), it asks
 * before throwing them away.
 */
export function useLeaveSettings() {
  const router = useRouter();
  const { isDirty, saveProblems, handleSave, setConfirmModal } = useSettingsContext();

  return async (e: React.MouseEvent, href: string) => {
    if (!isDirty) return;
    e.preventDefault();
    if (saveProblems.length === 0 && await handleSave()) {
      router.push(href);
      return;
    }
    setConfirmModal({
      show: true,
      title: "Sair sem guardar?",
      description: saveProblems.length > 0
        ? `Há alterações por guardar que não podem ser guardadas: ${saveProblems.join(" · ")} Se sair agora, perde-as.`
        : "Não foi possível guardar as últimas alterações. Se sair agora, perde-as.",
      confirmText: "Sair sem guardar",
      icon: LogOut,
      onConfirm: () => router.push(href),
    });
  };
}
