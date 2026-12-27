"use client";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Calendar, Cake, Loader2, Send, User, Users } from "lucide-react";
import { createInvitation } from "@/lib/invitations";
import {
  HONOREE_AGE_MAX, HONOREE_NAME_MAX_LENGTH, HONOREE_RELATIONS, HOSTS_LINE_MAX_LENGTH, birthdayInvitationDefaults, birthdayRsvpDeadline, ofHonoree,
  relationLabel, type HonoreePronoun, type HonoreeRelation,
} from "@/lib/invitation-types";
import { validateName } from "@/lib/validation";
import { getTemplate, templatesFor } from "@/lib/templates";
import { useToast } from "@/components/ui/Toast";

const errorStyle: React.CSSProperties = { color: "hsl(var(--error))", fontSize: "0.82rem", marginTop: "0.3rem", fontWeight: 500 };

/**
 * The birthday half of the "create an invitation" wizard: who it's for, how
 * old, who invites and the date, then straight to the new invitation's
 * dashboard on the birthday template. Photos, the party's place and the
 * programme are added there, in Settings. A birthday has RSVP, guest links and
 * the dashboard exactly as a wedding does (src/lib/invitation-types.ts).
 */
export default function BirthdayStep() {
  const router = useRouter();
  const { error } = useToast();
  const [name, setName] = useState("");
  const [pronoun, setPronoun] = useState<HonoreePronoun>("ela");
  const [age, setAge] = useState("");
  const [hosts, setHosts] = useState("");
  const [relation, setRelation] = useState<HonoreeRelation | null>(null);
  const [templateId, setTemplateId] = useState("festa");
  const [eventDate, setEventDate] = useState("");
  const [loading, setLoading] = useState(false);

  const nameError = name ? validateName(name, true) : null;
  const ageNumber = age.trim() === "" ? null : Number(age);
  const ageError = ageNumber !== null && (!Number.isInteger(ageNumber) || ageNumber < 1 || ageNumber > HONOREE_AGE_MAX)
    ? `A idade deve ser um número de 1 a ${HONOREE_AGE_MAX}.`
    : null;
  const canCreate = !!name.trim() && !nameError && !ageError && !!eventDate && !loading;
  const firstName = name.trim().split(/\s+/)[0] || "";

  const handleCreate = async () => {
    if (!canCreate) return;
    setLoading(true);
    try {
      const inv = await createInvitation({
        ...birthdayInvitationDefaults({ honoreeName: name, honoreePronoun: pronoun, honoreeAge: ageNumber, hostsLine: hosts, honoreeRelation: relation, templateId }),
        eventDate,
        rsvpDeadlineDate: birthdayRsvpDeadline(eventDate),
        status: "PUBLISHED",
      });
      if (inv) {
        router.push(`/dashboard/${inv.id}?created=true`);
      } else {
        setLoading(false);
      }
    } catch (err) {
      error(err instanceof Error ? err.message : "Erro ao criar convite");
      setLoading(false);
    }
  };

  return (
    <>
      <div style={{ marginBottom: "2rem" }}>
        <h2 style={{ fontFamily: "var(--serif)", fontSize: "1.75rem", fontWeight: 700, marginBottom: "0.5rem" }}>De quem é o aniversário? 🎂</h2>
        <p style={{ color: "hsl(var(--fg2))" }}>O nome, a idade e a data da festa. As fotografias, o local e o programa acrescentam-se depois, no convite.</p>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
        <div className="field">
          <label htmlFor="birthday-name" className="label">Nome do aniversariante</label>
          <div className="input-wrap"><User className="input-icon" size={17} /><input id="birthday-name" type="text" placeholder="Ex: Ayla" className="input" maxLength={HONOREE_NAME_MAX_LENGTH} value={name} onChange={e => setName(e.target.value)} /></div>
          {nameError && <div style={errorStyle}>⚠️ {nameError}</div>}
        </div>

        <div className="field">
          <span id="birthday-pronoun-label" className="label">Como nos referimos a quem faz anos</span>
          <div role="radiogroup" aria-labelledby="birthday-pronoun-label" style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            {(["ela", "ele"] as const).map(p => (
              <button
                key={p}
                type="button"
                role="radio"
                aria-checked={pronoun === p}
                className={`btn ${pronoun === p ? "btn-primary" : "btn-ghost"}`}
                style={{ padding: "0.6rem 1.25rem", color: pronoun === p ? "white" : undefined }}
                onClick={() => setPronoun(p)}
              >
                {p === "ela" ? `Ela${firstName ? ` (da ${firstName})` : ""}` : `Ele${firstName ? ` (do ${firstName})` : ""}`}
              </button>
            ))}
          </div>
        </div>

        <div className="responsive-two-col">
          <div className="field">
            <label htmlFor="birthday-age" className="label">Quantos anos faz</label>
            <div className="input-wrap"><Cake className="input-icon" size={17} /><input id="birthday-age" type="number" inputMode="numeric" min={1} max={HONOREE_AGE_MAX} placeholder="Ex: 1" className="input" value={age} onChange={e => setAge(e.target.value)} /></div>
            {ageError && <div style={errorStyle}>⚠️ {ageError}</div>}
          </div>
          <div className="field">
            <label htmlFor="birthday-date" className="label">Data da festa</label>
            <div className="input-wrap"><Calendar className="input-icon" size={17} /><input id="birthday-date" type="date" className="input" value={eventDate} onChange={e => setEventDate(e.target.value)} /></div>
          </div>
        </div>

        <div className="field">
          <label htmlFor="birthday-hosts" className="label">Quem convida (opcional)</label>
          <div className="input-wrap"><Users className="input-icon" size={17} style={{ top: "1.1rem", transform: "none" }} /><textarea id="birthday-hosts" rows={2} style={{ borderRadius: "1rem", resize: "vertical" }} placeholder={firstName ? `Ex: Os pais ${ofHonoree({ honoreeName: firstName, honoreePronoun: pronoun })}` : "Ex: Os pais da Ayla"} className="input" maxLength={HOSTS_LINE_MAX_LENGTH} value={hosts} onChange={e => setHosts(e.target.value)} /></div>
          <div style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))", marginTop: "0.3rem" }}>Aparece no convite como «Com carinho, …». Pode mudar de linha: os nomes ficam então por baixo de «Com carinho,». Nas mensagens: «Luísa e Benjamim têm o prazer de o(a) convidar…». Se quem faz anos convida sozinho, escolha «O próprio» abaixo e deixe em branco.</div>
        </div>

        <RelationPicker value={relation} pronoun={pronoun} onChange={setRelation} />

        <div className="field">
          <span id="birthday-template-label" className="label">Modelo</span>
          <div role="radiogroup" aria-labelledby="birthday-template-label" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: "0.6rem" }}>
            {templatesFor("birthday").map((t) => {
              const on = templateId === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setTemplateId(t.id)}
                  style={{ padding: "0.9rem 0.75rem", borderRadius: "1rem", cursor: "pointer", textAlign: "center", background: t.colors.bg, color: t.colors.text, border: on ? `3px solid hsl(var(--p))` : "1px solid hsl(var(--border))", boxShadow: on ? "0 6px 18px -8px hsl(var(--p) / 0.6)" : "none" }}
                >
                  <div aria-hidden="true" style={{ fontSize: "1.25rem" }}>{t.styles.decoration === "balloons" ? "🎈" : "🎂"}</div>
                  <div style={{ fontWeight: 700, color: t.colors.primary, marginTop: "0.25rem" }}>{t.name}</div>
                  <div style={{ fontSize: "0.72rem", color: t.colors.muted }}>{t.category === "Dark" ? "Escuro" : "Claro"}</div>
                </button>
              );
            })}
          </div>
          <p aria-live="polite" style={{ margin: "0.6rem 0 0", fontSize: "0.85rem", color: "hsl(var(--fg2))" }}>{getTemplate(templateId).about}</p>
        </div>

        <button type="button" className="btn btn-primary" style={{ color: "white", marginTop: "0.5rem" }} disabled={!canCreate} onClick={handleCreate}>
          {loading ? <Loader2 size={18} className="anim-spin" /> : <Send size={18} />} Criar convite de aniversário
        </button>
      </div>
    </>
  );
}

/**
 * Who the honoree is to the hosts (optional), for the WhatsApp invitation's
 * "o aniversário do seu filho Elon". Shared with Settings.
 */
export function RelationPicker({ value, pronoun, onChange, idPrefix = "birthday" }: {
  value: HonoreeRelation | null;
  pronoun: string | null | undefined;
  onChange: (relation: HonoreeRelation | null) => void;
  idPrefix?: string;
}) {
  const options: [HonoreeRelation | null, string][] = [[null, "Não dizer"], ...HONOREE_RELATIONS.map((r) => [r, relationLabel(r, pronoun)] as [HonoreeRelation, string])];
  return (
    <div className="field">
      <span id={`${idPrefix}-relation-label`} className="label">Parentesco com quem convida (opcional)</span>
      <div role="radiogroup" aria-labelledby={`${idPrefix}-relation-label`} style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
        {options.map(([r, label]) => (
          <button
            key={label}
            type="button"
            role="radio"
            aria-checked={value === r}
            className={`btn ${value === r ? "btn-primary" : "btn-ghost"}`}
            style={{ padding: "0.5rem 1rem", color: value === r ? "white" : undefined }}
            onClick={() => onChange(r)}
          >
            {label}
          </button>
        ))}
      </div>
      <div style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))", marginTop: "0.3rem" }}>Nas mensagens: «…para o aniversário do seu filho Elon», ou «…para o seu aniversário» com «O próprio».</div>
    </div>
  );
}
