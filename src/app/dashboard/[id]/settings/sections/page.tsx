"use client";
import React, { useState, useRef } from "react";
import {
  Clock, Image as ImgIcon, Layout, History, BookOpen, Plus, Loader2, Camera, Video, Bold, Italic,
  AlignLeft, AlignCenter, AlignRight, Heart, Trash2,
} from "lucide-react";
import { useSettingsContext } from "../SettingsContext";
import Toggle from "@/components/ui/Toggle";
import SectionToggle from "@/components/dashboard/SectionToggle";
import ProgramItemRow from "@/components/dashboard/settings/ProgramItemRow";
import ThankYouSettingsCard from "@/components/dashboard/settings/ThankYouSettingsCard";
import { DEFAULT_COUNTDOWN_TEMPLATE, COUNTDOWN_MESSAGE_PLACEHOLDERS } from "@/lib/countdown-notifications";

export default function SettingsSectionsPage() {
  const {
    inv,
    updateInv,
    uploading,
    uploadProgress,
    uploadTotalFiles,
    uploadFileIndex,
    handleFileSelect,
    setConfirmModal,
  } = useSettingsContext();

  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({});
  const storyContentRef = useRef<HTMLTextAreaElement>(null);

  if (!inv) return null;

  const wrapStoryContentSelection = (marker: string) => {
    const el = storyContentRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const value = inv.storyContent || "";
    const newValue = value.slice(0, start) + marker + value.slice(start, end) + marker + value.slice(end);
    updateInv({ storyContent: newValue });
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + marker.length, end + marker.length);
    });
  };

  const setStoryContentLineAlign = (align: "left" | "center" | "right") => {
    const el = storyContentRef.current;
    if (!el) return;
    const value = inv.storyContent || "";
    const cursor = el.selectionStart;
    const lineStart = value.lastIndexOf("\n", cursor - 1) + 1;
    const lineEndIdx = value.indexOf("\n", cursor);
    const lineEnd = lineEndIdx === -1 ? value.length : lineEndIdx;
    const line = value.slice(lineStart, lineEnd);
    const stripped = line.replace(/^\[(left|center|right)\]\s*/, "");
    const newLine = align === "left" ? stripped : `[${align}] ${stripped}`;
    const newValue = value.slice(0, lineStart) + newLine + value.slice(lineEnd);
    updateInv({ storyContent: newValue });
    requestAnimationFrame(() => {
      el.focus();
      const delta = newLine.length - line.length;
      el.setSelectionRange(cursor + delta, cursor + delta);
    });
  };

  const toggleItemExpand = (id: string) => {
    setExpandedItems(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const removeProgramItem = (i: number) => {
    setConfirmModal({
      show: true,
      title: "Remover Item do Programa",
      description: "Tem a certeza que deseja remover este item do programa?",
      onConfirm: () => {
        const newItems = inv.programItems.filter((_, idx) => idx !== i);
        updateInv({ programItems: newItems });
      }
    });
  };

  const getUploadLabel = (field: string) => {
    if (uploadProgress === null) return "A carregar...";
    if (field === "gallery" && uploadTotalFiles > 1) {
      return `Carregando foto ${uploadFileIndex} de ${uploadTotalFiles} (${uploadProgress}%)`;
    }
    return `Carregando... ${uploadProgress}%`;
  };

  return (
            <div style={{ display: "grid", gap: "1.5rem" }}>
      {/* Contagem Decrescente */}
      <SectionToggle
        icon={<Clock size={20} />}
        title="Contagem Decrescente"
        desc="Mostra quanto tempo falta para o grande dia."
        enabled={!!inv.showCountdown}
        onToggle={v => updateInv({ showCountdown: v })}
      />

      {/* Lembrete Diário de Contagem por WhatsApp */}
      <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.5rem" }}>
          <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
            <div className="stat-card" style={{ padding: "0.75rem", borderRadius: "0.75rem" }}><Heart size={20} className="grad" /></div>
            <div>
              <h4 style={{ fontWeight: 700 }}>Lembrete Diário por WhatsApp</h4>
              <p style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))" }}>Todos os dias, envia a contagem decrescente para vocês os dois — uma pequena mensagem de amor até ao grande dia.</p>
            </div>
          </div>
          <Toggle enabled={!!inv.countdownReminderEnabled} onToggle={v => updateInv({ countdownReminderEnabled: v })} />
        </div>
        {inv.countdownReminderEnabled && (
          <div style={{ display: "grid", gap: "1.25rem", borderTop: "1px solid hsl(var(--border))", paddingTop: "1.5rem" }}>
            <div className="field" style={{ margin: 0 }}>
              <label className="label">Números para receber o lembrete</label>
              <div style={{ display: "grid", gap: "0.6rem" }}>
                {inv.countdownRecipientPhones.map((phone, i) => (
                  <div key={i} style={{ display: "flex", gap: "0.5rem" }}>
                    <input
                      type="tel"
                      className="input"
                      style={{ flex: 1 }}
                      placeholder="Ex: 841234567"
                      value={phone}
                      onChange={e => {
                        const next = [...inv.countdownRecipientPhones];
                        next[i] = e.target.value;
                        updateInv({ countdownRecipientPhones: next });
                      }}
                    />
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ padding: "0.6rem", color: "hsl(var(--error))" }}
                      onClick={() => updateInv({ countdownRecipientPhones: inv.countdownRecipientPhones.filter((_, idx) => idx !== i) })}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ border: "2px dashed hsl(var(--border))", borderRadius: "1rem", padding: "0.75rem" }}
                  onClick={() => updateInv({ countdownRecipientPhones: [...inv.countdownRecipientPhones, ""] })}
                >
                  <Plus size={16} /> Adicionar Número
                </button>
              </div>
              <p style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", marginTop: "0.5rem" }}>
                Normalmente o seu número e o do seu par. Requer o WhatsApp (Evolution API) configurado no servidor.
              </p>
            </div>

            <div className="field" style={{ margin: 0 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "0.5rem", marginBottom: "0.5rem" }}>
                <label className="label" style={{ margin: 0 }}>Mensagem</label>
                {inv.countdownReminderTemplate != null && (
                  <button
                    type="button"
                    onClick={() => updateInv({ countdownReminderTemplate: null })}
                    style={{ background: "transparent", border: "none", color: "hsl(var(--fg2))", fontSize: "0.72rem", fontWeight: 600, cursor: "pointer", textDecoration: "underline", padding: 0 }}
                  >
                    ↺ Restaurar padrão
                  </button>
                )}
              </div>
              <textarea
                className="input"
                rows={4}
                style={{ borderRadius: "1rem", width: "100%", fontFamily: "var(--font)", resize: "vertical", boxSizing: "border-box" }}
                value={inv.countdownReminderTemplate ?? DEFAULT_COUNTDOWN_TEMPLATE}
                onChange={e => updateInv({ countdownReminderTemplate: e.target.value })}
              />
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center", marginTop: "0.75rem" }}>
                <span style={{ fontSize: "0.72rem", color: "hsl(var(--fg2))", fontWeight: 500 }}>Inserir:</span>
                {COUNTDOWN_MESSAGE_PLACEHOLDERS.map(({ token, label }) => (
                  <button
                    key={token}
                    type="button"
                    className="btn btn-ghost"
                    title={label}
                    style={{ padding: "0.4rem 0.8rem", fontSize: "0.75rem", borderRadius: "999px" }}
                    onClick={() => updateInv({ countdownReminderTemplate: `${inv.countdownReminderTemplate ?? DEFAULT_COUNTDOWN_TEMPLATE} ${token}` })}
                  >
                    {token}
                  </button>
                ))}
              </div>
              <p style={{ fontSize: "0.72rem", color: "hsl(var(--fg2))", marginTop: "0.5rem" }}>
                O padrão foi escrito para soar como se fosse enviado por si — sinta-se à vontade para o reescrever à sua maneira.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Agradecimento Pós-Casamento por WhatsApp */}
      <ThankYouSettingsCard inv={inv} updateInv={updateInv} />

      {/* Galeria de Fotos Toggle */}
      <SectionToggle
        icon={<ImgIcon size={20} />}
        title="Galeria de Fotos"
        desc="Exibe a coleção de fotos do casal."
        enabled={!!inv.showGallery}
        onToggle={v => updateInv({ showGallery: v })}
      >
        <div className="field">
          <label className="label">Estilo da Galeria</label>
          {/* Four across where there's room, two by two on small phones. */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(5.5rem, 1fr))", gap: "0.5rem" }}>
            {([
              { id: 'grid', label: 'Grelha' },
              { id: 'carousel', label: 'Carrossel' },
              { id: 'masonry', label: 'Mosaico' },
              { id: 'stacked', label: 'Polaroid' }
            ] as const).map(l => (
              <button
                key={l.id}
                type="button"
                className={`btn ${(inv.galleryLayout || 'grid') === l.id ? "btn-primary" : "btn-ghost"}`}
                style={{ padding: "0.5rem", fontSize: "0.8rem", color: (inv.galleryLayout || 'grid') === l.id ? "white" : undefined }}
                onClick={() => updateInv({ galleryLayout: l.id })}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>
      </SectionToggle>

      {/* Vídeo do Casal */}
      <SectionToggle
        icon={<Video size={20} />}
        title="Vídeo do Casal"
        desc="Incorpore um vídeo (YouTube, Vimeo ou link direto) no convite."
        enabled={!!inv.showVideo}
        onToggle={v => updateInv({ showVideo: v, videoUrl: v ? inv.videoUrl : undefined })}
      >
        <div className="field">
          <label className="label">Link do Vídeo</label>
          <input
            type="text"
            className="input"
            placeholder="https://www.youtube.com/watch?v=... ou https://vimeo.com/..."
            value={inv.videoUrl || ""}
            onChange={e => updateInv({ videoUrl: e.target.value })}
          />
          <p style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", marginTop: "0.5rem" }}>
            Aceita links do YouTube, Vimeo ou um link direto para um ficheiro de vídeo.
          </p>
        </div>
      </SectionToggle>

      {/* Mapa de Mesas */}
      <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.5rem" }}>
          <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
            <div className="stat-card" style={{ padding: "0.75rem", borderRadius: "0.75rem" }}><Layout size={20} className="grad" /></div>
            <div>
              <h4 style={{ fontWeight: 700 }}>Mapa de Mesas</h4>
              <p style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))" }}>Permite que os convidados encontrem o seu lugar.</p>
            </div>
          </div>
          <Toggle
            enabled={!!inv.showSeating}
            onToggle={v => {
              updateInv({ showSeating: v, seatingRevealDate: v ? inv.seatingRevealDate : undefined });
            }}
          />
        </div>
        {inv.showSeating && (
          <div style={{ display: "grid", gap: "1.25rem", borderTop: "1px solid hsl(var(--border))", paddingTop: "1.5rem" }}>
            <div className="field">
              <label className="label">Data de Revelação</label>
              <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
                <input
                  type="date"
                  className="input"
                  style={{ flex: 1 }}
                  value={inv.seatingRevealDate?.split('T')[0] || ""}
                  onChange={e => updateInv({ seatingRevealDate: e.target.value })}
                />
                {inv.seatingRevealDate && (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ padding: "0.6rem 1rem", fontSize: "0.8rem", color: "hsl(var(--error))", flexShrink: 0 }}
                    onClick={() => updateInv({ seatingRevealDate: "" })}
                    title="Remover data — o mapa ficará visível imediatamente"
                  >
                    Remover data
                  </button>
                )}
              </div>
              <p style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", marginTop: "0.5rem" }}>
                {inv.seatingRevealDate
                  ? `O mapa só ficará visível a partir de ${new Date(inv.seatingRevealDate).toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', year: 'numeric' })}.`
                  : "Opcional. Sem data definida, o mapa fica visível assim que guardar."}
              </p>
            </div>
            {inv.seatingRevealDate && (
              <div className="field">
                <label className="label">Nota adicional (opcional)</label>
                <textarea
                  className="input"
                  rows={3}
                  style={{ borderRadius: "1rem", width: "100%", fontFamily: "var(--font)", resize: "vertical", boxSizing: "border-box" }}
                  placeholder="Ex: Entretanto, não se esqueça de confirmar a sua presença!"
                  value={inv.seatingRevealNote || ""}
                  onChange={e => updateInv({ seatingRevealNote: e.target.value })}
                />
                <p style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", marginTop: "0.5rem" }}>
                  Aparece por baixo da mensagem «A sua mesa será revelada no dia…» até à data de revelação. Com a Lista de Presentes ativa, a mensagem já indica quando a lista fica disponível — não precisa de o escrever aqui.
                </p>
              </div>
            )}
            {inv.seatingRevealDate && (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingTop: "1.25rem", borderTop: "1px solid hsl(var(--border))" }}>
                <div style={{ paddingRight: "1rem" }}>
                  <label className="label" style={{ marginBottom: "0.2rem" }}>Notificar convidados por WhatsApp</label>
                  <p style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))" }}>
                    Envia automaticamente uma mensagem de WhatsApp com a mesa ao convidado no dia da revelação.
                  </p>
                </div>
                <Toggle enabled={inv.notifyGuestOnTableReveal !== false} onToggle={v => updateInv({ notifyGuestOnTableReveal: v })} />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Nossa História */}
      <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.5rem" }}>
          <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
            <div className="stat-card" style={{ padding: "0.75rem", borderRadius: "0.75rem" }}><History size={20} className="grad" /></div>
            <div>
              <h4 style={{ fontWeight: 700 }}>Nossa História</h4>
              <p style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))" }}>Conte como tudo começou.</p>
            </div>
          </div>
          <Toggle enabled={!!inv.showStory} onToggle={v => updateInv({ showStory: v })} />
        </div>
        {inv.showStory && (
          <div style={{ display: "grid", gap: "1.25rem", borderTop: "1px solid hsl(var(--border))", paddingTop: "1.5rem" }}>
            <div className="field">
              <label className="label">Título da História</label>
              <input type="text" className="input" placeholder="Ex: Como nos conhecemos" value={inv.storyTitle || ""} onChange={e => updateInv({ storyTitle: e.target.value })} />
            </div>
            <div className="field">
              <label className="label">Conteúdo</label>
              <div style={{ display: "flex", gap: "0.4rem", marginBottom: "0.5rem" }}>
                <button type="button" className="btn btn-ghost" style={{ padding: "0.4rem 0.6rem" }} title="Negrito" onClick={() => wrapStoryContentSelection("**")}>
                  <Bold size={14} />
                </button>
                <button type="button" className="btn btn-ghost" style={{ padding: "0.4rem 0.6rem" }} title="Itálico" onClick={() => wrapStoryContentSelection("*")}>
                  <Italic size={14} />
                </button>
                <span style={{ width: 1, background: "hsl(var(--border))", margin: "0 0.15rem" }} />
                <button type="button" className="btn btn-ghost" style={{ padding: "0.4rem 0.6rem" }} title="Alinhar à esquerda" onClick={() => setStoryContentLineAlign("left")}>
                  <AlignLeft size={14} />
                </button>
                <button type="button" className="btn btn-ghost" style={{ padding: "0.4rem 0.6rem" }} title="Centralizar" onClick={() => setStoryContentLineAlign("center")}>
                  <AlignCenter size={14} />
                </button>
                <button type="button" className="btn btn-ghost" style={{ padding: "0.4rem 0.6rem" }} title="Alinhar à direita" onClick={() => setStoryContentLineAlign("right")}>
                  <AlignRight size={14} />
                </button>
              </div>
              <textarea ref={storyContentRef} className="input" rows={6} style={{ borderRadius: "1rem" }} value={inv.storyContent || ""} onChange={e => updateInv({ storyContent: e.target.value })} />
              <span style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", marginTop: "0.25rem", display: "block" }}>Selecione um trecho e use Negrito/Itálico. Cada linha (parágrafo) pode ser alinhada individualmente com o cursor nela.</span>
            </div>
            <div className="field">
              <label className="label">Imagem da História</label>
              <div className="upload-zone" style={{ height: "140px", maxWidth: "300px" }} onClick={() => {
                const el = document.getElementById("story-up") as HTMLInputElement | null;
                if (el) el.click();
              }}>
                {uploading === "storyImage" ? (
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.5rem", color: "hsl(var(--p))" }}>
                    <Loader2 className="spin" size={24} />
                    <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>{getUploadLabel("storyImage")}</span>
                  </div>
                ) : inv.storyImage ? (
                  <div style={{ position: "relative", width: "100%", height: "100%" }}>
                    <img src={inv.storyImage || undefined} loading="lazy" decoding="async" alt="Foto da secção Nossa História" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    <div className="upload-overlay" style={{
                      position: "absolute",
                      inset: 0,
                      background: "rgba(0,0,0,0.45)",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "0.25rem",
                      color: "white",
                      opacity: 0,
                      transition: "opacity 0.2s"
                    }}>
                      <Camera size={20} />
                      <span style={{ fontSize: "0.75rem", fontWeight: 500 }}>Alterar Imagem</span>
                    </div>
                    <div style={{
                      position: "absolute",
                      bottom: "0.5rem",
                      left: "50%",
                      transform: "translateX(-50%)",
                      background: "rgba(0,0,0,0.6)",
                      backdropFilter: "blur(4px)",
                      color: "white",
                      padding: "0.25rem 0.6rem",
                      borderRadius: "1rem",
                      fontSize: "0.7rem",
                      fontWeight: 500,
                      display: "flex",
                      alignItems: "center",
                      gap: "0.25rem",
                      pointerEvents: "none"
                    }}>
                      <Camera size={12} />
                      <span>Alterar</span>
                    </div>
                  </div>
                ) : <Plus />}
                <input id="story-up" type="file" accept="image/*" style={{ display: "none" }} onChange={e => handleFileSelect(e, "storyImage")} />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Felicitações */}
      <SectionToggle
        icon={<BookOpen size={20} />}
        title="Felicitações"
        desc="Permite que os convidados deixem mensagens de carinho."
        enabled={!!inv.showGuestbook}
        onToggle={v => updateInv({ showGuestbook: v })}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>Moderador de Mensagens</div>
            <p style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))" }}>Novas mensagens precisam da sua aprovação para serem exibidas.</p>
          </div>
          <Toggle enabled={inv.requireMessageModeration !== false} onToggle={v => updateInv({ requireMessageModeration: v })} />
        </div>
      </SectionToggle>

      {/* Programa */}
      <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.5rem" }}>
          <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
            <div className="stat-card" style={{ padding: "0.75rem", borderRadius: "0.75rem" }}><Clock size={20} className="grad" /></div>
            <div>
              <h4 style={{ fontWeight: 700 }}>Programa do Evento</h4>
              <p style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))" }}>Defina o cronograma do seu dia especial.</p>
            </div>
          </div>
          <Toggle enabled={!!inv.showProgram} onToggle={v => updateInv({ showProgram: v })} />
        </div>
        {inv.showProgram && (
          <div style={{ borderTop: "1px solid hsl(var(--border))", paddingTop: "1.5rem" }}>
            <div className="field" style={{ marginBottom: "1.5rem" }}>
              <label className="label">Alinhamento do Programa</label>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                {([
                  { id: 'left', label: 'Esquerda' },
                  { id: 'center', label: 'Centro' },
                  { id: 'right', label: 'Direita' }
                ] as const).map(a => (
                  <button
                    key={a.id}
                    type="button"
                    className={`btn ${(inv.programAlignment || 'center') === a.id ? "btn-primary" : "btn-ghost"}`}
                    style={{ flex: 1, padding: "0.5rem", fontSize: "0.8rem", color: (inv.programAlignment || 'center') === a.id ? "white" : undefined }}
                    onClick={() => updateInv({ programAlignment: a.id })}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Program Items as Elegant Expandable Cards */}
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem", marginBottom: "1.5rem" }}>
              {(inv.programItems || []).map((item, i) => (
                <ProgramItemRow
                  key={item.id}
                  item={item}
                  isExpanded={!!expandedItems[item.id]}
                  onToggleExpand={() => toggleItemExpand(item.id)}
                  onRemove={() => removeProgramItem(i)}
                  onFieldChange={(field, value) => {
                    const newItems = [...inv.programItems];
                    newItems[i] = { ...newItems[i], [field]: value };
                    updateInv({ programItems: newItems });
                  }}
                />
              ))}
            </div>

            <button type="button" className="btn btn-ghost" style={{ width: "100%", border: "2px dashed hsl(var(--border))", borderRadius: "1rem", padding: "1rem" }} onClick={() => {
              const newItem = { id: Math.random().toString(36).slice(2), time: "", title: "", location: "", map: "" };
              updateInv({ programItems: [...(inv.programItems || []), newItem] });
              // Automatically expand the newly added item
              setExpandedItems(prev => ({ ...prev, [newItem.id]: true }));
            }}>
              <Plus size={16} /> Adicionar Item ao Programa
            </button>
          </div>
        )}
            </div>
          </div>
  );
}
