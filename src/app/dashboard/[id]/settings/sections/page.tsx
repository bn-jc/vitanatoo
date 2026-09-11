"use client";
import React, { useState } from "react";
import {
  Clock, Image as ImgIcon, Layout, History, BookOpen, Trash2, Plus, Loader2, Camera, ChevronDown, ChevronUp,
} from "lucide-react";
import { useSettingsContext } from "../layout";
import Toggle from "@/components/ui/Toggle";
import SectionToggle from "@/components/dashboard/SectionToggle";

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

  if (!inv) return null;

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
          <div style={{ display: "flex", gap: "0.5rem" }}>
            {[
              { id: 'grid', label: 'Grelha' },
              { id: 'carousel', label: 'Carrossel' },
              { id: 'masonry', label: 'Mosaico' },
              { id: 'stacked', label: 'Polaroid' }
            ].map(l => (
              <button
                key={l.id}
                type="button"
                className={`btn ${(inv.galleryLayout || 'grid') === l.id ? "btn-primary" : "btn-ghost"}`}
                style={{ flex: 1, padding: "0.5rem", fontSize: "0.8rem", color: (inv.galleryLayout || 'grid') === l.id ? "white" : undefined }}
                onClick={() => updateInv({ galleryLayout: l.id as any })}
              >
                {l.label}
              </button>
            ))}
          </div>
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
                  onChange={e => updateInv({ seatingRevealDate: e.target.value || undefined })}
                />
                {inv.seatingRevealDate && (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ padding: "0.6rem 1rem", fontSize: "0.8rem", color: "hsl(var(--error))", flexShrink: 0 }}
                    onClick={() => updateInv({ seatingRevealDate: undefined })}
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
              <textarea className="input" rows={6} style={{ borderRadius: "1rem" }} value={inv.storyContent || ""} onChange={e => updateInv({ storyContent: e.target.value })} />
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
                    <img src={inv.storyImage || undefined} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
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
                {[
                  { id: 'left', label: 'Esquerda' },
                  { id: 'center', label: 'Centro' },
                  { id: 'right', label: 'Direita' }
                ].map(a => (
                  <button
                    key={a.id}
                    type="button"
                    className={`btn ${(inv.programAlignment || 'center') === a.id ? "btn-primary" : "btn-ghost"}`}
                    style={{ flex: 1, padding: "0.5rem", fontSize: "0.8rem", color: (inv.programAlignment || 'center') === a.id ? "white" : undefined }}
                    onClick={() => updateInv({ programAlignment: a.id as any })}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Program Items as Elegant Expandable Cards */}
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem", marginBottom: "1.5rem" }}>
              {(inv.programItems || []).map((item, i) => {
                const isExpanded = !!expandedItems[item.id];
                return (
                  <div
                    key={item.id}
                    style={{
                      background: "hsl(var(--card2))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "1rem",
                      padding: "1rem",
                      display: "flex",
                      flexDirection: "column",
                      gap: "0.75rem",
                      transition: "all 0.2s"
                    }}
                  >
                    <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                      <input
                        type="text"
                        className="input input-plain"
                        style={{ width: "90px", fontWeight: 700, textAlign: "center" }}
                        placeholder="10:00"
                        value={item.time || ""}
                        onChange={e => {
                          const newItems = [...inv.programItems];
                          newItems[i].time = e.target.value;
                          updateInv({ programItems: newItems });
                        }}
                      />
                      <input
                        type="text"
                        className="input input-plain"
                        style={{ flex: 1, fontWeight: 600 }}
                        placeholder="Ex: Cerimónia Religiosa"
                        value={item.title || ""}
                        onChange={e => {
                          const newItems = [...inv.programItems];
                          newItems[i].title = e.target.value;
                          updateInv({ programItems: newItems });
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => toggleItemExpand(item.id)}
                        className="btn btn-ghost"
                        style={{ padding: "0.4rem", borderRadius: "50%" }}
                        title={isExpanded ? "Ocultar detalhes" : "Mostrar detalhes"}
                      >
                        {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{ padding: "0.4rem", color: "hsl(var(--error))", borderRadius: "50%" }}
                        onClick={() => removeProgramItem(i)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>

                    {isExpanded && (
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 1fr",
                          gap: "0.75rem",
                          borderTop: "1px solid hsl(var(--border))",
                          paddingTop: "0.75rem",
                          marginTop: "0.25rem"
                        }}
                      >
                        <div className="field" style={{ margin: 0 }}>
                          <label className="label" style={{ fontSize: "0.75rem" }}>Local</label>
                          <input
                            type="text"
                            className="input input-plain"
                            placeholder="Ex: Catedral de Maputo"
                            value={item.location || ""}
                            onChange={e => {
                              const newItems = [...inv.programItems];
                              newItems[i].location = e.target.value;
                              updateInv({ programItems: newItems });
                            }}
                          />
                        </div>
                        <div className="field" style={{ margin: 0 }}>
                          <label className="label" style={{ fontSize: "0.75rem" }}>Link de Localização (Google Maps)</label>
                          <input
                            type="text"
                            className="input input-plain"
                            placeholder="https://maps.google.com/..."
                            value={item.map || ""}
                            onChange={e => {
                              const newItems = [...inv.programItems];
                              newItems[i].map = e.target.value;
                              updateInv({ programItems: newItems });
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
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
