"use client";
import { useRef, useState } from "react";
import { Loader2, MapPin, X } from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import { saveInvitationResult, type Invitation, type ProgramItem } from "@/lib/invitations";
import { withPlace } from "@/lib/event-place";
import { isBirthday } from "@/lib/invitation-types";

/**
 * The first next step of a new invitation: where it is, and its hours, which
 * until then are only the template's guess. Typed here, without going to
 * Settings.
 */
export default function PlaceStep({ inv, onSaved, onLater }: { inv: Invitation; onSaved: (inv: Invitation) => void; onLater: () => void }) {
  const { success, error } = useToast();
  const [place, setPlace] = useState("");
  const [items, setItems] = useState(inv.programItems ?? []);
  const [missing, setMissing] = useState(false);
  const [saving, setSaving] = useState(false);
  const placeRef = useRef<HTMLInputElement>(null);
  const showHours = inv.showProgram !== false && items.length > 0;

  const change = (id: string, changes: Partial<ProgramItem>) => setItems(items.map((it) => (it.id === id ? { ...it, ...changes } : it)));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!place.trim()) {
      setMissing(true);
      placeRef.current?.focus();
      return;
    }
    setSaving(true);
    const saved = await saveInvitationResult({ ...inv, ...withPlace(place, items) });
    setSaving(false);
    if ("error" in saved) return error(saved.error);
    success("Local guardado no convite.");
    onSaved(saved.invitation);
  };

  return (
    <form className="next-step-card glass place-step" role="region" aria-label="Próximo passo" noValidate onSubmit={save}>
      <div className="next-step-icon"><MapPin size={20} /></div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <span className="next-step-eyebrow">Próximo passo</span>
        <h3 className="next-step-title">Onde e a que horas?</h3>
        <p className="next-step-text">O convite ainda não diz o local.{showHours && ` As horas são uma sugestão: acerte-as${items.length > 1 ? " e tire o que não houver" : ""}.`}</p>
        <div className="field" style={{ marginTop: "0.9rem" }}>
          <label htmlFor="place-step-place" className="label">{isBirthday(inv) ? "Local da festa" : "Local do casamento"}</label>
          <input ref={placeRef} id="place-step-place" type="text" className="input" placeholder="Ex: Salão Nobre, Maputo" value={place} aria-invalid={missing} aria-describedby={missing ? "place-step-problem" : undefined}
            onChange={(e) => { setPlace(e.target.value); setMissing(false); }} />
          {missing && <p id="place-step-problem" className="onb-problem">Escreva o local.</p>}
        </div>
        {showHours && (
          <div className="place-step-hours">
            {items.map((item) => (
              <div key={item.id} role="group" aria-label={item.title}>
                <span>{item.title}</span>
                <input type="time" className="input" aria-label={`Hora: ${item.title}`} value={item.time || ""} onChange={(e) => change(item.id, { time: e.target.value })} />
                {items.length > 1 && (
                  <button type="button" className="btn btn-ghost btn-sm btn-icon" aria-label={`Tirar ${item.title}`} onClick={() => setItems(items.filter((it) => it.id !== item.id))}><X size={15} /></button>
                )}
                {items.length > 1 && (
                  <input type="text" className="input" aria-label={`Local: ${item.title}`} placeholder="Local, se for noutro sítio" value={item.location || ""} onChange={(e) => change(item.id, { location: e.target.value })} />
                )}
              </div>
            ))}
          </div>
        )}
        {showHours && items.length > 1 && <p className="next-step-text" style={{ marginTop: "0.75rem" }}>No convite, os momentos aparecem pela ordem das horas.</p>}
        <div className="place-step-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>{saving && <Loader2 className="spin" size={16} />} Guardar local e horas</button>
          <button type="button" className="btn btn-ghost" disabled={saving} onClick={onLater}>Ainda não sei</button>
        </div>
      </div>
    </form>
  );
}
