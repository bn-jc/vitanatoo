import type { Dispatch, SetStateAction } from "react";
import { saveGuest, deleteGuest, assignGuestGroup, type Guest } from "@/lib/invitations";
import type { ConfirmModalState } from "@/components/ui/ConfirmModal";
import { getStatusConfig } from "@/components/dashboard/guests/GuestStatusBadge";

export type { ConfirmModalState } from "@/components/ui/ConfirmModal";

export interface GuestFormValues {
  name: string;
  phone: string;
  count: number;
  childrenCount: number;
  tableId: string;
  /** Guest group id; blank = no group. */
  groupId: string;
  message: string;
  /** Custom URL slug override. Blank = auto-generate from name (create) / keep existing (edit). */
  slug: string;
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
    // saveGuest decides create-vs-update from `!!guest.id` at runtime, so a
    // new guest is deliberately sent without one despite Guest.id being
    // required in the type - asserted at the call site below.
    const newGuest: Omit<Guest, "id"> = {
      invitationId,
      name: guestForm.name,
      phone: guestForm.phone,
      count: guestForm.count,
      childrenCount: guestForm.childrenCount,
      status: "PENDING",
      tableId: guestForm.tableId || undefined,
      groupId: guestForm.groupId || null,
      message: guestForm.message || undefined,
      slug: guestForm.slug.trim() || undefined,
    };

    try {
      const saved = await saveGuest(newGuest as Guest);
      if (saved) {
        setGuests((prev) => [...prev, saved]);
        onAdded();
        onSuccess("Convidado adicionado!");
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : "Erro ao adicionar convidado.");
    }
  };

  const handleUpdateGuest = async (guestId: string, guestForm: GuestFormValues, onSaved: () => void) => {
    const existing = guests.find((g) => g.id === guestId);
    if (!existing) return;

    try {
      const saved = await saveGuest({
        ...existing,
        name: guestForm.name,
        phone: guestForm.phone,
        count: guestForm.count,
        childrenCount: guestForm.childrenCount,
        // null (not undefined, which JSON drops) so choosing "Sem mesa" /
        // "Sem grupo" actually clears it.
        tableId: guestForm.tableId || null,
        groupId: guestForm.groupId || null,
        message: guestForm.message || undefined,
        slug: guestForm.slug.trim() || undefined,
      });
      if (saved) {
        setGuests((prev) => prev.map((g) => (g.id === guestId ? saved : g)));
        onSaved();
        onSuccess("Convidado atualizado!");
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : "Erro ao atualizar convidado.");
    }
  };

  const handleToggleStatus = async (gId: string) => {
    const g = guests.find((x) => x.id === gId);
    if (!g) return;
    let newStatus: "PENDING" | "CONFIRMED" | "DECLINED" = "PENDING";
    if (g.status === "PENDING") newStatus = "CONFIRMED";
    else if (g.status === "CONFIRMED") newStatus = "DECLINED";
    else if (g.status === "DECLINED") newStatus = "PENDING";

    try {
      const updated = await saveGuest({ ...g, status: newStatus });
      if (updated) {
        setGuests((prev) => prev.map((x) => (x.id === gId ? updated : x)));
        onSuccess(`${g.name}: ${getStatusConfig(newStatus).label}.`);
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : "Não foi possível mudar o estado do convidado.");
    }
  };

  const handleDeleteGuest = (gId: string, onDeleted?: () => void) => {
    const name = guests.find((g) => g.id === gId)?.name;
    setConfirmModal({
      show: true,
      title: "Remover Convidado",
      description: name
        ? `Tem a certeza que deseja remover "${name}"? O link pessoal deixa de funcionar e a resposta perde-se.`
        : "Tem a certeza que deseja remover este convidado permanentemente?",
      onConfirm: async () => {
        const ok = await deleteGuest(gId);
        if (ok) {
          setGuests((prev) => prev.filter((g) => g.id !== gId));
          onSuccess("Convidado removido.");
          onDeleted?.();
        } else {
          onError("Não foi possível remover o convidado. Tente novamente.");
        }
      },
    });
  };

  const handleBulkDelete = () => {
    if (selectedIds.length === 0) return;
    const ids = selectedIds;
    setConfirmModal({
      show: true,
      title: "Remover Selecionados",
      description: `Tem a certeza que deseja remover ${ids.length === 1 ? "o convidado selecionado" : `os ${ids.length} convidados selecionados`} permanentemente?`,
      onConfirm: async () => {
        const removed: string[] = [];
        for (const gid of ids) {
          if (await deleteGuest(gid)) removed.push(gid);
        }
        setGuests((prev) => prev.filter((g) => !removed.includes(g.id)));
        // Whatever couldn't be removed stays selected, ready to try again.
        setSelectedIds(ids.filter((gid) => !removed.includes(gid)));
        const failed = ids.length - removed.length;
        if (failed === 0) onSuccess(removed.length === 1 ? "Convidado removido." : `${removed.length} convidados removidos.`);
        else onError(`${failed} de ${ids.length} convidados não foram removidos (continuam selecionados). Tente novamente.`);
      },
    });
  };

  const handleBulkStatus = async (status: "CONFIRMED" | "PENDING") => {
    if (selectedIds.length === 0) return;
    const ids = selectedIds;

    const updatedGuests: Guest[] = [];
    for (const gid of ids) {
      const g = guests.find((x) => x.id === gid);
      if (!g) continue;
      try {
        const updated = await saveGuest({ ...g, status });
        if (updated) updatedGuests.push(updated);
      } catch {
        // Counted below; the rest still get updated.
      }
    }
    setGuests((prev) =>
      prev.map((g) => {
        const found = updatedGuests.find((ug) => ug.id === g.id);
        return found || g;
      })
    );
    const updatedIds = updatedGuests.map((g) => g.id);
    setSelectedIds(ids.filter((gid) => !updatedIds.includes(gid)));
    const failed = ids.length - updatedGuests.length;
    const n = updatedGuests.length;
    if (failed === 0) {
      onSuccess(`${n === 1 ? "1 convidado marcado" : `${n} convidados marcados`} como ${getStatusConfig(status).label.toLowerCase()}.`);
    } else {
      onError(`${failed} de ${ids.length} convidados não foram atualizados (continuam selecionados). Tente novamente.`);
    }
  };

  /** Moves the selected guests into `groupId` (null = no group) in one request. */
  const handleBulkGroup = async (groupId: string | null, groupName: string) => {
    if (selectedIds.length === 0) return;
    const ids = selectedIds;
    try {
      await assignGuestGroup(invitationId, ids, groupId);
      setGuests((prev) => prev.map((g) => (ids.includes(g.id) ? { ...g, groupId } : g)));
      setSelectedIds([]);
      const n = ids.length;
      const who = n === 1 ? "1 convidado" : `${n} convidados`;
      onSuccess(groupId
        ? `${who} ${n === 1 ? "movido" : "movidos"} para "${groupName}".`
        : `${who} ${n === 1 ? "ficou" : "ficaram"} sem grupo.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Erro ao mudar o grupo.");
    }
  };

  return {
    handleAddGuest,
    handleUpdateGuest,
    handleToggleStatus,
    handleDeleteGuest,
    handleBulkDelete,
    handleBulkStatus,
    handleBulkGroup,
  };
}
