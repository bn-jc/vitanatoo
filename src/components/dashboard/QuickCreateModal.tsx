"use client";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, ChevronRight, Sparkles } from "lucide-react";

interface QuickCreateModalProps {
  show: boolean;
  onClose: () => void;
}

export default function QuickCreateModal({ show, onClose }: QuickCreateModalProps) {
  const router = useRouter();
  const [quickForm, setQuickForm] = useState({ bride: "", groom: "", date: "" });

  const validateDate = (dateStr: string) => {
    if (!dateStr) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const eventDate = new Date(dateStr);
    if (eventDate < today) {
      return "A data do evento não pode ser no passado.";
    }
    return null;
  };

  const brideError = quickForm.bride && quickForm.bride.trim().length > 0 && quickForm.bride.trim().length < 2 ? "Mínimo 2 caracteres" : null;
  const groomError = quickForm.groom && quickForm.groom.trim().length > 0 && quickForm.groom.trim().length < 2 ? "Mínimo 2 caracteres" : null;
  const dateError = quickForm.date ? validateDate(quickForm.date) : null;

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    // Build query params to pre-fill the onboarding wizard
    const params = new URLSearchParams();
    if (quickForm.bride.trim()) params.set("bride", quickForm.bride.trim());
    if (quickForm.groom.trim()) params.set("groom", quickForm.groom.trim());
    if (quickForm.date) params.set("date", quickForm.date);
    router.push(`/onboarding?${params.toString()}`);
    onClose();
  };

  if (!show) return null;

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}>
      <form onSubmit={handleStart} className="auth-card modal-container" style={{ maxWidth: 420, width: "100%", padding: "2.5rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem" }}>
          <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.5rem", fontWeight: 700 }}>Novo Convite 💍</h3>
          <button type="button" onClick={onClose} className="btn btn-ghost" style={{ padding: "0.5rem" }}><Plus size={20} style={{ transform: "rotate(45deg)" }} /></button>
        </div>

        <p style={{ fontSize: "0.875rem", color: "hsl(var(--fg2))", marginBottom: "1.5rem", lineHeight: 1.6 }}>
          Comece com o essencial — pode personalizar tudo (template, fotos, música) no próximo passo.
        </p>

        <div style={{ display: "grid", gap: "1.25rem", marginBottom: "2rem" }}>
          <div className="field">
            <label className="label">Nome da Noiva</label>
            <input type="text" className="input" placeholder="Ex: Maria" value={quickForm.bride} onChange={e => setQuickForm(p => ({ ...p, bride: e.target.value }))} />
            {brideError && <div style={{ color: "hsl(var(--error))", fontSize: "0.8rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {brideError}</div>}
          </div>
          <div className="field">
            <label className="label">Nome do Noivo</label>
            <input type="text" className="input" placeholder="Ex: João" value={quickForm.groom} onChange={e => setQuickForm(p => ({ ...p, groom: e.target.value }))} />
            {groomError && <div style={{ color: "hsl(var(--error))", fontSize: "0.8rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {groomError}</div>}
          </div>
          <div className="field">
            <label className="label">Data (Opcional)</label>
            <input type="date" className="input" value={quickForm.date} onChange={e => setQuickForm(p => ({ ...p, date: e.target.value }))} />
            {dateError && <div style={{ color: "hsl(var(--error))", fontSize: "0.8rem", marginTop: "0.3rem", fontWeight: 500 }}>⚠️ {dateError}</div>}
          </div>
        </div>
        <button
          type="submit"
          disabled={!!(brideError || groomError || dateError)}
          className="btn btn-primary"
          style={{ width: "100%", color: "white", padding: "1rem", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem" }}
        >
          <Sparkles size={17} /> Continuar para o Assistente
        </button>
      </form>
    </div>
  );
}
