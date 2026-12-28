"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarPlus } from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import { cloneInvitation, type CloneInvitationOptions, type Invitation } from "@/lib/invitations";
import { useInstance } from "@/lib/InstanceContext";
import { hasPaidTools } from "@/lib/plans";
import CloneInvitationModal from "./CloneInvitationModal";

/**
 * "Adicionar outro dia": the same event on another date (the lobolo, the
 * Sunday), as an invitation of its own with its own guests, the names fixed
 * and paid for as an extra date (POST /api/invitations/[id]/clone, `extraDate`).
 */
export default function AddDayCard({ inv }: { inv: Invitation }) {
  const router = useRouter();
  const { success, error } = useToast();
  const { mode } = useInstance();
  const [show, setShow] = useState(false);

  const add = async (options: CloneInvitationOptions) => {
    try {
      const day = await cloneInvitation(inv.id, { ...options, extraDate: true });
      if (!day) throw new Error("Não foi possível adicionar o dia.");
      success("Dia adicionado. Veja o programa e o local deste dia.");
      setShow(false);
      router.push(`/dashboard/${day.id}`);
    } catch (err) {
      error(err instanceof Error ? err.message : "Não foi possível adicionar o dia.");
    }
  };

  return (
    <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
      <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", marginBottom: "0.5rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
        <CalendarPlus size={18} className="grad" aria-hidden /> O evento tem mais do que um dia?
      </h3>
      <p className="settings-hint" style={{ margin: "0 0 1rem" }}>
        Cada dia (por exemplo o lobolo, o sábado e o domingo) tem o seu convite, com a sua data, o seu programa e a sua lista de convidados. Num evento com plano pago, cada dia a mais custa metade.
      </p>
      <button type="button" className="btn btn-ghost" onClick={() => setShow(true)}>
        <CalendarPlus size={15} aria-hidden /> Adicionar outro dia
      </button>
      <CloneInvitationModal show={show} day withTables={hasPaidTools(mode, inv)} defaultTitle="" onClose={() => setShow(false)} onConfirm={add} />
    </div>
  );
}
