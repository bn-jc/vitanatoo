import { useState, type Dispatch, type SetStateAction } from "react";
import { saveGuest, type Guest, type Table } from "@/lib/invitations";

interface UseGuestRowActionsParams {
  eventSlug: string;
  tables: Table[];
  setGuests: Dispatch<SetStateAction<Guest[]>>;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

/** The quick actions on each guest list row: copy their link, change their table. */
export function useGuestRowActions({ eventSlug, tables, setGuests, onSuccess, onError }: UseGuestRowActionsParams) {
  // Whose link was just copied, for the row's "copied" tick (2s).
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyLink = async (g: Guest) => {
    const url = `${window.location.origin}/${eventSlug}/${g.slug}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      onError(`Não foi possível copiar automaticamente. O link é: ${url}`);
      return;
    }
    setCopiedId(g.id);
    setTimeout(() => setCopiedId(null), 2000);
    onSuccess("Link copiado!");
  };

  const changeTable = async (g: Guest, tableId: string) => {
    try {
      // null, not undefined (which JSON drops), so "Sem mesa" clears it.
      const updated = await saveGuest({ ...g, tableId: tableId || null });
      if (updated) {
        // Merged: the saved row has no message history, and without it the guest looks never contacted.
        setGuests(prev => prev.map(x => x.id === g.id ? { ...x, ...updated } : x));
        const table = tables.find(t => t.id === tableId);
        onSuccess(table ? `Mesa de ${g.name}: ${table.name}.` : `${g.name} ficou sem mesa.`);
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : "Não foi possível mudar a mesa.");
    }
  };

  return { copiedId, copyLink, changeTable };
}
