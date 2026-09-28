import type { Dispatch, SetStateAction } from "react";
import {
  createGuestGroup,
  renameGuestGroup,
  deleteGuestGroup,
  type Guest,
  type GuestGroup,
} from "@/lib/invitations";
import type { ConfirmModalState } from "./useGuestCrud";

interface UseGuestGroupsParams {
  invitationId: string;
  guests: Guest[];
  setGuests: Dispatch<SetStateAction<Guest[]>>;
  setGroups: Dispatch<SetStateAction<GuestGroup[]>>;
  groupFilter: string;
  setGroupFilter: Dispatch<SetStateAction<string>>;
  setConfirmModal: Dispatch<SetStateAction<ConfirmModalState | null>>;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

/** Create/rename/delete for the invitation's guest groups (the group manager). */
export function useGuestGroups({
  invitationId,
  guests,
  setGuests,
  setGroups,
  groupFilter,
  setGroupFilter,
  setConfirmModal,
  onSuccess,
  onError,
}: UseGuestGroupsParams) {
  /** Resolves true on success, so the caller can clear its input. */
  const handleCreateGroup = async (name: string): Promise<boolean> => {
    try {
      const created = await createGuestGroup(invitationId, name);
      setGroups((prev) => [...prev, created]);
      onSuccess(`Grupo "${created.name}" criado.`);
      return true;
    } catch (err) {
      onError(err instanceof Error ? err.message : "Erro ao criar grupo.");
      return false;
    }
  };

  const handleRenameGroup = async (id: string, name: string): Promise<boolean> => {
    try {
      const updated = await renameGuestGroup(id, name);
      setGroups((prev) => prev.map((g) => (g.id === id ? updated : g)));
      onSuccess("Grupo renomeado.");
      return true;
    } catch (err) {
      onError(err instanceof Error ? err.message : "Erro ao renomear grupo.");
      return false;
    }
  };

  const handleDeleteGroup = (group: GuestGroup) => {
    const memberCount = guests.filter((g) => g.groupId === group.id).length;
    setConfirmModal({
      show: true,
      title: `Eliminar o grupo "${group.name}"?`,
      description: memberCount > 0
        ? `Os ${memberCount} convidados deste grupo não são apagados: ficam sem grupo.`
        : "Este grupo ainda não tem convidados.",
      confirmText: "Eliminar",
      onConfirm: async () => {
        try {
          await deleteGuestGroup(group.id);
          setGroups((prev) => prev.filter((g) => g.id !== group.id));
          setGuests((prev) => prev.map((g) => (g.groupId === group.id ? { ...g, groupId: null } : g)));
          if (groupFilter === group.id) setGroupFilter("ALL");
          onSuccess("Grupo eliminado.");
        } catch (err) {
          onError(err instanceof Error ? err.message : "Erro ao eliminar grupo.");
        }
      },
    });
  };

  return { handleCreateGroup, handleRenameGroup, handleDeleteGroup };
}
