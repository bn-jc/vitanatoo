import type { Dispatch, SetStateAction } from "react";
import { saveGuest, deleteGuest, type Guest, type Invitation } from "@/lib/invitations";

export interface ConfirmModalState {
  show: boolean;
  title: string;
  description: string;
  confirmText?: string;
  onConfirm: () => void;
}

export interface GuestFormValues {
  name: string;
  phone: string;
  count: number;
  tableId: string;
  message: string;
}

interface UseGuestCrudParams {
  invitationId: string;
  inv: Invitation | null;
  guests: Guest[];
  setGuests: Dispatch<SetStateAction<Guest[]>>;
  selectedIds: string[];
  setSelectedIds: Dispatch<SetStateAction<string[]>>;
  setConfirmModal: Dispatch<SetStateAction<ConfirmModalState | null>>;
  onNavigateToUpgrade: () => void;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

function requiresActivation(inv: Invitation | null, setConfirmModal: UseGuestCrudParams["setConfirmModal"], onNavigateToUpgrade: () => void) {
  if (inv?.isPaid) return false;
  setConfirmModal({
    show: true,
    title: "Ativação Necessária 💳",
    description:
      "Este convite encontra-se com o pagamento pendente. Por favor, ative o seu convite para poder alterar o status de presença (RSVP) dos convidados.",
    confirmText: "Efetuar Pagamento",
    onConfirm: onNavigateToUpgrade,
  });
  return true;
}

export function useGuestCrud({
  invitationId,
  inv,
  guests,
  setGuests,
  selectedIds,
  setSelectedIds,
  setConfirmModal,
  onNavigateToUpgrade,
  onSuccess,
  onError,
}: UseGuestCrudParams) {
  const handleAddGuest = async (guestForm: GuestFormValues, onAdded: () => void) => {
    // Client-side limit validation
    const currentTotal = guests.reduce((sum, g) => sum + g.count, 0);
    const guestLimit = inv?.tier === "tier1" ? 100 : inv?.tier === "tier2" ? 250 : Infinity;
    const requestedCount = Number(guestForm.count) || 1;

    if (currentTotal + requestedCount > guestLimit) {
      const tierName = inv?.tier === "tier1" ? "Básico" : "Standard";
      setConfirmModal({
        show: true,
        title: "Limite de Convidados Atingido 💳",
        description: `O seu plano ${tierName} tem um limite de ${guestLimit} convidados. Tem atualmente ${currentTotal} adicionados, e tentar adicionar mais ${requestedCount} excede este limite. Gostaria de fazer o upgrade do seu plano para adicionar mais convidados?`,
        confirmText: "Fazer Upgrade",
        onConfirm: onNavigateToUpgrade,
      });
      return;
    }

    const newGuest: any = {
      invitationId,
      name: guestForm.name,
      phone: guestForm.phone,
      count: guestForm.count,
      status: "PENDING",
      tableId: guestForm.tableId || undefined,
      message: guestForm.message || undefined,
    };

    try {
      const saved = await saveGuest(newGuest);
      if (saved) {
        setGuests((prev) => [...prev, saved]);
        onAdded();
        onSuccess("Convidado adicionado!");
      }
    } catch (err: any) {
      onError(err.message || "Erro ao adicionar convidado.");
    }
  };

  const handleToggleStatus = async (gId: string) => {
    if (requiresActivation(inv, setConfirmModal, onNavigateToUpgrade)) return;

    const g = guests.find((x) => x.id === gId);
    if (!g) return;
    let newStatus: "PENDING" | "CONFIRMED" | "DECLINED" = "PENDING";
    if (g.status === "PENDING") newStatus = "CONFIRMED";
    else if (g.status === "CONFIRMED") newStatus = "DECLINED";
    else if (g.status === "DECLINED") newStatus = "PENDING";

    const updated = await saveGuest({ ...g, status: newStatus });
    if (updated) {
      setGuests((prev) => prev.map((x) => (x.id === gId ? updated : x)));
      onSuccess("Status do convidado atualizado!");
    }
  };

  const handleDeleteGuest = (gId: string) => {
    setConfirmModal({
      show: true,
      title: "Remover Convidado",
      description: "Tem a certeza que deseja remover este convidado permanentemente?",
      onConfirm: async () => {
        const ok = await deleteGuest(gId);
        if (ok) {
          setGuests((prev) => prev.filter((g) => g.id !== gId));
          onSuccess("Convidado removido.");
        }
      },
    });
  };

  const handleBulkDelete = () => {
    if (selectedIds.length === 0) return;
    setConfirmModal({
      show: true,
      title: "Remover Selecionados",
      description: `Tem a certeza que deseja remover os ${selectedIds.length} convidados selecionados permanentemente?`,
      onConfirm: async () => {
        for (const gid of selectedIds) {
          await deleteGuest(gid);
        }
        setGuests((prev) => prev.filter((g) => !selectedIds.includes(g.id)));
        setSelectedIds([]);
        onSuccess("Convidados removidos.");
      },
    });
  };

  const handleBulkStatus = async (status: "CONFIRMED" | "PENDING") => {
    if (requiresActivation(inv, setConfirmModal, onNavigateToUpgrade)) return;
    if (selectedIds.length === 0) return;

    const updatedGuests: Guest[] = [];
    for (const gid of selectedIds) {
      const g = guests.find((x) => x.id === gid);
      if (g) {
        const updated = await saveGuest({ ...g, status });
        if (updated) updatedGuests.push(updated);
      }
    }
    setGuests((prev) =>
      prev.map((g) => {
        const found = updatedGuests.find((ug) => ug.id === g.id);
        return found || g;
      })
    );
    setSelectedIds([]);
    onSuccess("Status atualizado!");
  };

  return {
    handleAddGuest,
    handleToggleStatus,
    handleDeleteGuest,
    handleBulkDelete,
    handleBulkStatus,
  };
}
