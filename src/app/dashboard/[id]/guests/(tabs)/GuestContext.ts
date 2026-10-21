import { createContext, useContext, type Dispatch, type SetStateAction } from "react";
import type { Invitation, Guest, Table, GuestGroup, SentMessage } from "@/lib/invitations";
import type { ConfirmModalState } from "@/components/ui/ConfirmModal";

export type ActiveSection = "guests" | "tables" | "broadcast" | "logs";

interface GuestContextType {
  inv: Invitation | null;
  setInv: Dispatch<SetStateAction<Invitation | null>>;
  guests: Guest[];
  setGuests: Dispatch<SetStateAction<Guest[]>>;
  tables: Table[];
  setTables: Dispatch<SetStateAction<Table[]>>;
  groups: GuestGroup[];
  setGroups: Dispatch<SetStateAction<GuestGroup[]>>;
  sentMessages: SentMessage[];
  setSentMessages: Dispatch<SetStateAction<SentMessage[]>>;
  loading: boolean;
  setLoading: Dispatch<SetStateAction<boolean>>;
  loadingLogs: boolean;
  setLoadingLogs: Dispatch<SetStateAction<boolean>>;

  waTemplate: string;
  nudgeTemplate: string;
  infoTemplate: string;
  savingTemplates: boolean;
  saveTemplates: (patch: Partial<{ waTemplate: string; nudgeTemplate: string; infoTemplate: string }>) => Promise<boolean>;

  confirmModal: ConfirmModalState | null;
  setConfirmModal: Dispatch<SetStateAction<ConfirmModalState | null>>;

  statusFilter: string;
  setStatusFilter: Dispatch<SetStateAction<string>>;
  /** "ALL", UNGROUPED_FILTER, or a group id — see src/lib/guests/groups.ts. */
  groupFilter: string;
  setGroupFilter: Dispatch<SetStateAction<string>>;

  activeSection: ActiveSection;
  setActiveSection: (s: ActiveSection) => void;
  /** Opens a guest's edit dialog in the Convidados list, from any section. */
  editGuest: (guestId: string) => void;

  loadLogs: () => Promise<void>;
  refreshData: () => Promise<void>;
  togglePublish: () => Promise<void>;
}

export const GuestContext = createContext<GuestContextType | null>(null);

export function useGuestContext() {
  const context = useContext(GuestContext);
  if (!context) {
    throw new Error("useGuestContext must be used within a GuestProvider");
  }
  return context;
}
