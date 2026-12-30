import type { Dispatch, SetStateAction } from "react";
import { saveGuest, deleteGuest, assignGuestGroup, batchUpdateGuests, type Guest, type Table } from "@/lib/invitations";
import type { ConfirmModalState } from "@/components/ui/ConfirmModal";
import { getStatusConfig } from "@/components/dashboard/guests/GuestStatusBadge";
import { serializeCompanionNames } from "@/lib/companion-names";
import { peopleComing } from "@/lib/guests/attending";

export type { ConfirmModalState } from "@/components/ui/ConfirmModal";

export interface GuestFormValues {
  name: string;
  phone: string;
  /** Another number for the same invitation; blank = none. */
  secondPhone?: string;
  count: number;
  tableId: string;
  /** Guest group id; blank = no group. */
  groupId: string;
  message: string;
  /** Custom URL slug override. Blank = auto-generate from name (create) / keep existing (edit). */
  slug: string;
  /** The others in the party, one field per person beyond the guest. */
  companionNames?: string[];
  /** How many of `count` are coming; null/undefined = all of them. */
  attendingCount?: number | null;
  /** The answer the owner picked here; undefined leaves the guest's own as it is. */
  status?: Guest["status"];
}

/** The form's "quantos vêm" as Guest.attendingCount stores it: null for everyone. */
function attendingCountForSave(form: GuestFormValues): number | null {
  const n = form.attendingCount;
  return n != null && n >= 1 && n < form.count ? n : null;
}

/** The form's companion names as Guest.companionNames stores them: only the
 * fields the party size still shows, blanks dropped. */
function companionNamesForSave(form: GuestFormValues): string | null {
  const shown = (form.companionNames ?? []).slice(0, Math.max(peopleComing(form) - 1, 0));
  return serializeCompanionNames(shown, form.count) ?? null;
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
      secondPhone: guestForm.secondPhone || null,
      count: guestForm.count,
      status: "PENDING",
      tableId: guestForm.tableId || undefined,
      groupId: guestForm.groupId || null,
      message: guestForm.message || undefined,
      slug: guestForm.slug.trim() || undefined,
      companionNames: companionNamesForSave(guestForm),
      attendingCount: attendingCountForSave(guestForm),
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
        ...(guestForm.status && { status: guestForm.status }),
        name: guestForm.name,
        phone: guestForm.phone,
        secondPhone: guestForm.secondPhone || null,
        count: guestForm.count,
        // null (not undefined, which JSON drops) so choosing "Sem mesa" /
        // "Sem grupo" actually clears it.
        tableId: guestForm.tableId || null,
        groupId: guestForm.groupId || null,
        message: guestForm.message || undefined,
        slug: guestForm.slug.trim() || undefined,
        companionNames: companionNamesForSave(guestForm),
        attendingCount: attendingCountForSave(guestForm),
      });
      if (saved) {
        setGuests((prev) => prev.map((g) => (g.id === guestId ? { ...g, ...saved } : g)));
        onSaved();
        onSuccess("Convidado atualizado!");
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : "Erro ao atualizar convidado.");
    }
  };

  const handleSetStatus = async (gId: string, newStatus: "PENDING" | "CONFIRMED" | "DECLINED") => {
    const g = guests.find((x) => x.id === gId);
    if (!g || g.status === newStatus) return;

    try {
      const updated = await saveGuest({ ...g, status: newStatus });
      if (updated) {
        setGuests((prev) => prev.map((x) => (x.id === gId ? { ...x, ...updated } : x)));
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

  const who = (n: number) => (n === 1 ? "1 convidado" : `${n} convidados`);

  const handleBulkDelete = () => {
    if (selectedIds.length === 0) return;
    const ids = selectedIds;
    setConfirmModal({
      show: true,
      title: "Remover Selecionados",
      description: `Tem a certeza que deseja remover ${ids.length === 1 ? "o convidado selecionado" : `os ${ids.length} convidados selecionados`} permanentemente? Os links pessoais deixam de funcionar.`,
      confirmText: ids.length === 1 ? "Remover" : `Remover ${ids.length}`,
      onConfirm: async () => {
        try {
          await batchUpdateGuests(invitationId, ids, { action: "delete" });
          setGuests((prev) => prev.filter((g) => !ids.includes(g.id)));
          setSelectedIds([]);
          onSuccess(ids.length === 1 ? "Convidado removido." : `${ids.length} convidados removidos.`);
        } catch (err) {
          onError(err instanceof Error ? err.message : "Não foi possível remover os convidados.");
        }
      },
    });
  };

  const handleBulkStatus = async (status: "CONFIRMED" | "PENDING" | "DECLINED") => {
    if (selectedIds.length === 0) return;
    const ids = selectedIds;
    try {
      await batchUpdateGuests(invitationId, ids, { action: "status", status });
      setGuests((prev) => prev.map((g) => (ids.includes(g.id) ? { ...g, status } : g)));
      setSelectedIds([]);
      onSuccess(`${who(ids.length)} ${ids.length === 1 ? "marcado" : "marcados"} como ${getStatusConfig(status).label.toLowerCase()}.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Não foi possível atualizar os convidados.");
    }
  };

  /** Seats the selected guests at `table` (null = no table) in one request. */
  const handleBulkTable = async (table: Table | null) => {
    if (selectedIds.length === 0) return;
    const ids = selectedIds;
    try {
      await batchUpdateGuests(invitationId, ids, { action: "table", tableId: table?.id ?? null });
      setGuests((prev) => prev.map((g) => (ids.includes(g.id) ? { ...g, tableId: table?.id ?? null } : g)));
      setSelectedIds([]);
      onSuccess(table ? `${who(ids.length)} na ${table.name}.` : `${who(ids.length)} ${ids.length === 1 ? "ficou" : "ficaram"} sem mesa.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Não foi possível mudar a mesa.");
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
      onSuccess(groupId
        ? `${who(n)} ${n === 1 ? "movido" : "movidos"} para "${groupName}".`
        : `${who(n)} ${n === 1 ? "ficou" : "ficaram"} sem grupo.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Erro ao mudar o grupo.");
    }
  };

  return {
    handleAddGuest,
    handleUpdateGuest,
    handleSetStatus,
    handleDeleteGuest,
    handleBulkDelete,
    handleBulkStatus,
    handleBulkTable,
    handleBulkGroup,
  };
}
