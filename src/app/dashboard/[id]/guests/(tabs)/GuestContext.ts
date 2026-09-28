import { createContext, useContext, type Dispatch, type SetStateAction } from "react";
import type { Invitation, Guest, Table, GuestGroup, SentMessage } from "@/lib/invitations";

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

  confirmModal: {
    show: boolean;
    title: string;
    description: string;
    confirmText?: string;
    onConfirm: () => void;
  } | null;
  setConfirmModal: Dispatch<SetStateAction<{
    show: boolean;
    title: string;
    description: string;
    confirmText?: string;
    onConfirm: () => void;
  } | null>>;

  statusFilter: string;
  setStatusFilter: Dispatch<SetStateAction<string>>;
  /** "ALL", UNGROUPED_FILTER, or a group id — see src/lib/guests/groups.ts. */
  groupFilter: string;
  setGroupFilter: Dispatch<SetStateAction<string>>;
  filterLoading: boolean;
  setFilterLoading: Dispatch<SetStateAction<boolean>>;

  activeSection: ActiveSection;
  setActiveSection: (s: ActiveSection) => void;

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
