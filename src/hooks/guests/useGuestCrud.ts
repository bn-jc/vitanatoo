import type { Dispatch, SetStateAction } from "react";
import { saveGuest, deleteGuest, type Guest } from "@/lib/invitations";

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
  childrenCount: number;
  tableId: string;
  message: string;
}

interface UseGuestCrudParams {
  invitationId: string;
  guests: Guest[];
  setGuests: Dispatch<SetStateAction<Guest[]>>;
  selectedIds: string[];
  setSelectedIds: Dispatch<SetStateAction<string[]>>;
  setConfirmModal: Dispatch<SetStateAction<ConfirmModalState | null>>;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

export function useGuestCrud({
  invitationId,
  guests,
  setGuests,
  selectedIds,
  setSelectedIds,
  setConfirmModal,
  onSuccess,
  onError,
}: UseGuestCrudParams) {
  const handleAddGuest = async (guestForm: GuestFormValues, onAdded: () => void) => {
    const newGuest: any = {
      invitationId,
      name: guestForm.name,
      phone: guestForm.phone,
      count: guestForm.count,
      childrenCount: guestForm.childrenCount,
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
