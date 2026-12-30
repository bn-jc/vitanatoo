"use client";
import React from "react";
import Link from "next/link";
import { Palette } from "lucide-react";
import { useSettingsContext } from "@/app/dashboard/[id]/settings/SettingsContext";
import SettingsSection from "../SettingsSection";
import LayoutPicker from "../LayoutPicker";
import PhotoShapePicker from "../PhotoShapePicker";
import { getTemplate, resolveDecoration, templatesFor } from "@/lib/templates";
import { switchTemplate } from "@/lib/template-setup";
import { isBirthday } from "@/lib/invitation-types";
import { resolveLayout } from "@/lib/layouts";
import Toggle from "@/components/ui/Toggle";

const BORDERS = [{ id: "none", label: "Nenhuma" }, { id: "thin", label: "Fina" }, { id: "ornate", label: "Ornada" }] as const;
const DECORATIONS = [{ id: "none", label: "Nenhuma" }, { id: "flowers", label: "Flores nos cantos 🌼" }] as const;
// Balloons are a birthday's: a wedding never offers them.
const BIRTHDAY_DECORATIONS = [...DECORATIONS, { id: "balloons", label: "Balões nos lados 🎈" }] as const;
const EFFECTS = [{ id: "none", label: "Nenhum" }, { id: "petals", label: "Pétalas 🌸" }, { id: "confetti", label: "Confettis 🎉" }] as const;
// Balloons let go when the invitation opens: a birthday's, like the balloons decoration.
const BIRTHDAY_EFFECTS = [...EFFECTS, { id: "balloons", label: "Balões a voar 🎈" }] as const;

const OPEN_THEME_CHOICES = [{ id: "device", label: "Como o telemóvel" }, { id: "light", label: "Claro" }, { id: "dark", label: "Escuro" }] as const;

/** The look as a whole: template, page layout, frame, corner flowers and the falling-petals/confetti or rising-balloons effect. */
export default function StyleSettings() {
  const { inv, updateInv } = useSettingsContext();
  if (!inv) return null;
  const tmpl = getTemplate(inv.templateId || "onyx");
  const border = inv.borderStyle || tmpl.styles.borderStyle;
  const decoration = resolveDecoration(inv.decoration, tmpl);
  const effect = inv.specialEffect || tmpl.styles.specialEffect || "none";
  // The arch round the photo: the "Real" cover and the regal page layout (birthdays) draw it.
  const hasArch = isBirthday(inv) && (inv.splashStyle === "regal" || resolveLayout(inv.layout, tmpl.styles.layout) === "regal");
  // Until it's chosen, an invitation opens the template's way (useInviteTheme).
  const openTheme = inv.openTheme ?? tmpl.defaultTheme ?? "device";
  const layout = resolveLayout(inv.layout, tmpl.styles.layout);
  const classicWedding = !isBirthday(inv) && layout === "classic";
  const choice = (on: boolean) => ({ className: `btn ${on ? "btn-primary" : "btn-ghost"}`, style: { flex: 1, padding: "0.6rem", fontSize: "0.8rem", color: on ? "white" : undefined } as React.CSSProperties, "aria-pressed": on });

  return (
    <SettingsSection id="style" icon={<Palette size={18} />} title="Modelo e estilo" summary={`Modelo ${tmpl.name}`} defaultOpen>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap", padding: "1rem", borderRadius: "1rem", background: "hsl(var(--card2))", border: "1px solid hsl(var(--border))" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <div style={{ width: 18, height: 18, borderRadius: "50%", background: `linear-gradient(135deg, ${tmpl.colors.primary}, ${tmpl.colors.secondary})` }} />
          <div>
            <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>{tmpl.name}</div>
            <div style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))" }}>Estilo: {tmpl.category}</div>
          </div>
        </div>
        {!isBirthday(inv) && (
          <Link href={`/templates?invId=${inv.id}`} className="btn btn-ghost btn-sm" style={{ color: "hsl(var(--p))", textDecoration: "none" }}>
            Mudar de modelo
          </Link>
        )}
      </div>
      {/* A birthday picks among the birthday templates right here (the gallery is weddings). */}
      {isBirthday(inv) && (
        <div className="field">
          <label className="label">Modelo</label>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            {templatesFor("birthday").map((t) => (
              <button key={t.id} type="button" {...choice(tmpl.id === t.id)} onClick={() => { if (t.id !== tmpl.id) updateInv({ decoration: null, ...switchTemplate(inv, t.id) }); }}>
                <span aria-hidden="true" style={{ display: "inline-block", width: 12, height: 12, borderRadius: "50%", marginRight: 6, verticalAlign: "-1px", background: `linear-gradient(135deg, ${t.colors.bg} 50%, ${t.colors.primary} 50%)`, border: "1px solid hsl(var(--border))" }} />
                {t.name}
              </button>
            ))}
          </div>
          <p className="settings-hint" style={{ margin: "0.5rem 0 0" }}>{tmpl.about}{tmpl.setup ? " A capa, a galeria, o programa e a data vêm com o modelo e podem mudar-se nas suas secções." : ""}</p>
        </div>
      )}
      <div className="field">
        <label className="label">Disposição da página</label>
        <LayoutPicker value={inv.layout} templateLayout={tmpl.styles.layout} onChange={(layout) => updateInv({ layout })} primaryColor={inv.customColors?.primary || tmpl.colors.primary} birthday={isBirthday(inv)} />
      </div>
      {(layout === "classic" || layout === "card") && (
        <div className="settings-option-row">
          <div>
            <label className="label">Abertura sem espaço vazio</label>
            <p className="settings-hint" style={{ margin: 0 }}>As fotografias aparecem logo por baixo das primeiras palavras, em vez de um ecrã inteiro só com texto.</p>
          </div>
          <Toggle label="Abertura sem espaço vazio" enabled={!!inv.compactOpening} onToggle={(v) => updateInv({ compactOpening: v })} />
        </div>
      )}
      {classicWedding && (
        <div className="settings-option-row">
          <div>
            <label className="label">Nomes e data no primeiro ecrã</label>
            <p className="settings-hint" style={{ margin: 0 }}>Logo ao abrir, por baixo do título: os vossos nomes, a data e o local.</p>
          </div>
          <Toggle label="Nomes e data no primeiro ecrã" enabled={!!inv.openingNames} onToggle={(v) => updateInv({ openingNames: v })} />
        </div>
      )}
      <div className="settings-option-row">
        <div>
          <label className="label">Leitura mais fácil</label>
          <p className="settings-hint" style={{ margin: 0 }}>Letras pequenas e botões maiores. Ao descer na página, os botões do topo saem da frente do texto.</p>
        </div>
        <Toggle label="Leitura mais fácil" enabled={!!inv.easyReading} onToggle={(v) => updateInv({ easyReading: v })} />
      </div>
      <div className="field">
        <label className="label">O convite abre em</label>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          {OPEN_THEME_CHOICES.map((o) => <button key={o.id} type="button" {...choice(openTheme === o.id)} onClick={() => updateInv({ openTheme: o.id })}>{o.label}</button>)}
        </div>
        <p className="settings-hint" style={{ margin: "0.5rem 0 0" }}>Cada convidado pode mudar entre claro e escuro no próprio convite.</p>
      </div>
      {/* A wedding's is with the couple's photos (CoupleSettings). */}
      {isBirthday(inv) && (
        <div className="field">
          <label className="label">Formato da foto</label>
          <PhotoShapePicker
            value={inv.photoShape || tmpl.styles.photoShape}
            onChange={(photoShape) => updateInv({ photoShape })}
            primaryColor={inv.customColors?.primary || tmpl.colors.primary}
            secondaryColor={inv.customColors?.secondary || tmpl.colors.secondary}
          />
        </div>
      )}
      <div className="field">
        <label className="label">Moldura</label>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          {BORDERS.map((b) => <button key={b.id} type="button" {...choice(border === b.id)} onClick={() => updateInv({ borderStyle: b.id })}>{b.label}</button>)}
        </div>
      </div>
      {hasArch && (
        <div className="settings-option-row">
          <div>
            <label className="label">Arco só em dourado</label>
            <p className="settings-hint" style={{ margin: 0 }}>
              A moldura em arco à volta da foto fica toda na cor dourada do modelo, como a coroa, sem a segunda cor.
            </p>
          </div>
          <Toggle label="Arco só em dourado" enabled={!!inv.regalGoldFrame} onToggle={(v) => updateInv({ regalGoldFrame: v })} />
        </div>
      )}
      <div className="field">
        <label className="label">Decoração</label>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          {(isBirthday(inv) ? BIRTHDAY_DECORATIONS : DECORATIONS).map((d) => <button key={d.id} type="button" {...choice(decoration === d.id)} onClick={() => updateInv({ decoration: d.id })}>{d.label}</button>)}
        </div>
      </div>
      <div className="field">
        <label className="label">Efeito especial</label>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          {(isBirthday(inv) ? BIRTHDAY_EFFECTS : EFFECTS).map((e) => <button key={e.id} type="button" {...choice(effect === e.id)} onClick={() => updateInv({ specialEffect: e.id })}>{e.label}</button>)}
        </div>
        {effect === "balloons" && (
          <p style={{ margin: "0.5rem 0 0", fontSize: "0.8rem", color: "hsl(var(--fg2))" }}>
            Os balões sobem por trás do texto quando o convidado abre o convite, e outra vez quando confirma presença.{decoration === "balloons" ? " Substituem os balões nos lados." : ""}
          </p>
        )}
      </div>
    </SettingsSection>
  );
}
