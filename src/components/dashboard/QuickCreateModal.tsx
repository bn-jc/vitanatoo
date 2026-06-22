"use client";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, ChevronRight } from "lucide-react";
import { createInvitation } from "@/lib/invitations";
import { useToast } from "@/components/ui/Toast";

interface QuickCreateModalProps {
  show: boolean;
  onClose: () => void;
}

export default function QuickCreateModal({ show, onClose }: QuickCreateModalProps) {
  const router = useRouter();
  const { error } = useToast();
  const [quickForm, setQuickForm] = useState({ bride: "", groom: "", date: "" });

  const validateName = (name: string, isRequired = false) => {
    if (isRequired && !name.trim()) return "Este campo é obrigatório.";
    if (name && name.trim().length < 2) return "O nome deve ter no mínimo 2 caracteres.";
    return null;
  };

  const validateDate = (dateStr: string) => {
    if (!dateStr) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const maxAdvance = new Date(today);
    maxAdvance.setDate(maxAdvance.getDate() + 60);
    maxAdvance.setHours(23, 59, 59, 999);
    
    const eventDate = new Date(dateStr);
    if (eventDate < today) {
      return "A data do evento não pode ser no passado.";
    }
    if (eventDate > maxAdvance) {
      return "A data do evento não pode ser superior a 60 dias de antecedência a partir de hoje.";
    }
    return null;
  };

  const brideError = quickForm.bride ? validateName(quickForm.bride, true) : null;
  const groomError = quickForm.groom ? validateName(quickForm.groom, true) : null;
  const dateError = quickForm.date ? validateDate(quickForm.date) : null;

  const handleQuickCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const bErr = validateName(quickForm.bride, true);
    const gErr = validateName(quickForm.groom, true);
    const dErr = validateDate(quickForm.date);
    
    if (bErr || gErr || dErr) {
      error(`Erros no formulário:\n${[bErr, gErr, dErr].filter(Boolean).map(x => `- ${x}`).join("\n")}`);
      return;
    }
    
    try {
      const inv = await createInvitation({
        title: `Casamento de ${quickForm.bride} & ${quickForm.groom}`,
        brideName: quickForm.bride,
        groomName: quickForm.groom,
        eventDate: quickForm.date || undefined,
        templateId: "onyx",
        status: 'DRAFT'
      });
      if (inv) router.push(`/dashboard/${inv.id}?created=true`);
    } catch (err: any) {
      error(err.message || "Erro ao criar convite");
    }
  };

  if (!show) return null;

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}>
      <form onSubmit={handleQuickCreate} className="auth-card modal-container" style={{ maxWidth: 420, width: "100%", padding: "2.5rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem" }}>
          <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.5rem", fontWeight: 700 }}>Início Rápido 💍</h3>
          <button type="button" onClick={onClose} className="btn btn-ghost" style={{ padding: "0.5rem" }}><Plus size={20} style={{ transform: "rotate(45deg)" }} /></button>
        </div>
        <div style={{ display: "grid", gap: "1.25rem", marginBottom: "2rem" }}>
          <div className="field">
            <label className="label">Nome da Noiva</label>
            <input type="text" className="input" placeholder="Ex: Maria" value={quickForm.bride} onChange={e => setQuickForm(p => ({ ...p, bride: e.target.value }))} required />
            {brideError && <div style={{ color: "hsl(var(--error))", fontSize: "0.8rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {brideError}</div>}
          </div>
          <div className="field">
            <label className="label">Nome do Noivo</label>
            <input type="text" className="input" placeholder="Ex: João" value={quickForm.groom} onChange={e => setQuickForm(p => ({ ...p, groom: e.target.value }))} required />
            {groomError && <div style={{ color: "hsl(var(--error))", fontSize: "0.8rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {groomError}</div>}
          </div>
          <div className="field">
            <label className="label">Data (Opcional)</label>
            <input type="date" className="input" value={quickForm.date} onChange={e => setQuickForm(p => ({ ...p, date: e.target.value }))} />
            {dateError && <div style={{ color: "hsl(var(--error))", fontSize: "0.8rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {dateError}</div>}
          </div>
        </div>
        <button type="submit" disabled={!!(brideError || groomError || dateError)} className="btn btn-primary" style={{ width: "100%", color: "white", padding: "1rem" }}>
          Criar e Editar <ChevronRight size={18} />
        </button>
      </form>
    </div>
  );
}
