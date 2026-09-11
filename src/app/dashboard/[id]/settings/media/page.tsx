"use client";
import React from "react";
import {
  Camera, Plus, Trash2, Loader2, Music, Check, Palette, Heart, Sparkles, RefreshCw,
} from "lucide-react";
import { useSettingsContext } from "../layout";
import { getTemplate } from "@/lib/templates";

export default function SettingsMediaPage() {
  const {
    inv,
    updateInv,
    uploading,
    uploadProgress,
    uploadTotalFiles,
    uploadFileIndex,
    handleFileSelect,
    handleAudioUpload,
    removeGalleryImage,
  } = useSettingsContext();

  if (!inv) return null;

  const tmpl = getTemplate(inv.templateId || "onyx");

  const getUploadLabel = (field: string) => {
    if (uploadProgress === null) return "A carregar...";
    if (field === "gallery" && uploadTotalFiles > 1) {
      return `Carregando foto ${uploadFileIndex} de ${uploadTotalFiles} (${uploadProgress}%)`;
    }
    return `Carregando... ${uploadProgress}%`;
  };

  const handleResetColor = (key: string) => {
    if (!inv.customColors) return;
    const nextColors = { ...inv.customColors };
    delete nextColors[key as keyof typeof nextColors];
    updateInv({
      customColors: Object.keys(nextColors).length > 0 ? nextColors : undefined
    });
  };

  return (
            <div style={{ display: "grid", gap: "2rem" }}>
      {/* 1. Fotos do Casal */}
      <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
        <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", marginBottom: "1.5rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Camera size={18} className="grad" /> Fotos do Casal & Formato
        </h3>
        <div className="stat-grid settings-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
          {(["brideImage", "groomImage"] as const).map(f => (
            <div key={f} className="field">
              <label className="label">{f === "brideImage" ? "Foto da Noiva" : "Foto do Noivo"}</label>
              <div className="upload-zone" style={{ height: "160px" }} onClick={() => {
                const el = document.getElementById(f) as HTMLInputElement | null;
                if (el) el.click();
              }}>
                {uploading === f ? (
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.5rem", color: "hsl(var(--p))" }}>
                    <Loader2 className="spin" size={24} />
                    <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>{getUploadLabel(f)}</span>
                  </div>
                ) : (
                  <div style={{ position: "relative", width: "100%", height: "100%" }}>
                    <img src={inv[f] || undefined} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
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
                      <span style={{ fontSize: "0.75rem", fontWeight: 500 }}>Alterar Foto</span>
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
                )}
                <input id={f} type="file" accept="image/*" style={{ display: "none" }} onChange={e => handleFileSelect(e, f)} />
              </div>
            </div>
          ))}
          <div className="field" style={{ gridColumn: "1/-1" }}>
            <label className="label">Formato das Fotos do Casal</label>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              {[
                { id: 'arch', label: 'Arco' },
                { id: 'diamond', label: 'Diamante' },
                { id: 'circle', label: 'Circular' },
                { id: 'square', label: 'Quadrado' },
                { id: 'squircle', label: 'Squircle' },
                { id: 'polaroid', label: 'Polaroid' },
                { id: 'heart', label: 'Coração' },
                { id: 'original', label: 'Sem Corte' }
              ].map(s => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => updateInv({ photoShape: s.id as any })}
                  className={`btn ${(inv.photoShape || tmpl.styles.photoShape) === s.id ? "btn-primary" : "btn-ghost"}`}
                  style={{ padding: "0.5rem 1.25rem", fontSize: "0.85rem", color: (inv.photoShape || tmpl.styles.photoShape) === s.id ? "white" : undefined }}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Capa & Entrada (Splash) */}
      <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
        <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", marginBottom: "1.5rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Heart size={18} className="grad" /> Ecrã de Entrada & Capa
        </h3>
        <div style={{ display: "grid", gap: "1.5rem" }}>
          <div style={{ display: "flex", gap: "1.5rem", flexWrap: "wrap", alignItems: "flex-start" }}>
            <div className="field" style={{ flex: 1, minWidth: "260px" }}>
              <label className="label">Foto da Capa (Abertura)</label>
              <div className="upload-zone" style={{ height: "200px" }} onClick={() => {
                const el = document.getElementById("splashImage") as HTMLInputElement | null;
                if (el) el.click();
              }}>
                {uploading === "splashImage" ? (
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.5rem", color: "hsl(var(--p))" }}>
                    <Loader2 className="spin" size={24} />
                    <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>{getUploadLabel("splashImage")}</span>
                  </div>
                ) : inv.splashImage ? (
                  <div style={{ position: "relative", width: "100%", height: "100%" }}>
                    <img src={inv.splashImage || undefined} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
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
                      <span style={{ fontSize: "0.75rem", fontWeight: 500 }}>Alterar Capa</span>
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
                <input id="splashImage" type="file" accept="image/*" style={{ display: "none" }} onChange={e => handleFileSelect(e, "splashImage")} />
              </div>
            </div>

            <div style={{ flex: 1.5, minWidth: "280px", display: "grid", gap: "1.25rem" }}>
              <div className="field">
                <label className="label">Estilo da Entrada (Splash)</label>
                <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                  {[
                    { id: 'envelope', label: 'Envelope ✉️' },
                    { id: 'clean', label: 'Limpo ✨' },
                    { id: 'hero', label: 'Capa Foto 📸' },
                    { id: 'gatefold', label: 'Deslizante 🚪' }
                  ].map(e => (
                    <button
                      key={e.id}
                      type="button"
                      className={`btn ${(inv.splashStyle || 'envelope') === e.id ? "btn-primary" : "btn-ghost"}`}
                      style={{ flex: 1, padding: "0.6rem", fontSize: "0.8rem", color: (inv.splashStyle || 'envelope') === e.id ? "white" : undefined }}
                      onClick={() => updateInv({ splashStyle: e.id as any })}
                    >
                      {e.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <label className="label">Estilo da Moldura do Convite</label>
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  {[
                    { id: 'none', label: 'Nenhuma' },
                    { id: 'thin', label: 'Fina' },
                    { id: 'ornate', label: 'Ornada' }
                  ].map(b => (
                    <button
                      key={b.id}
                      type="button"
                      className={`btn ${(inv.borderStyle || tmpl.styles.borderStyle) === b.id ? "btn-primary" : "btn-ghost"}`}
                      style={{ flex: 1, padding: "0.6rem", fontSize: "0.8rem", color: (inv.borderStyle || tmpl.styles.borderStyle) === b.id ? "white" : undefined }}
                      onClick={() => updateInv({ borderStyle: b.id as any })}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Cores Personalizadas */}
      <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
        <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", marginBottom: "0.5rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Palette size={18} className="grad" /> Paleta de Cores
        </h3>
        <p style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))", marginBottom: "1.5rem" }}>
          Altere as cores padrão do tema. Clique no círculo para abrir o selecionador ou escreva o código hex.
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1.5rem" }}>
          {[
            { key: 'primary', label: 'Cor Principal' },
            { key: 'secondary', label: 'Cor Secundária' },
            { key: 'bg', label: 'Fundo (Background)' },
            { key: 'card', label: 'Cartões/Seções' },
            { key: 'text', label: 'Texto Principal' },
            { key: 'muted', label: 'Texto Secundário' },
          ].map(c => {
            const hasCustom = !!inv.customColors?.[c.key as keyof typeof inv.customColors];
            const activeColor = inv.customColors?.[c.key as keyof typeof inv.customColors] || tmpl.colors[c.key as keyof typeof tmpl.colors] || "#ffffff";
            return (
              <div key={c.key} className="field">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.3rem" }}>
                  <label className="label" style={{ margin: 0 }}>{c.label}</label>
                  {hasCustom && (
                    <button
                      type="button"
                      onClick={() => handleResetColor(c.key)}
                      style={{ border: "none", background: "none", color: "hsl(var(--error))", fontSize: "0.7rem", fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: "0.15rem", padding: 0 }}
                      title="Repor cor padrão"
                    >
                      <RefreshCw size={10} /> Repor
                    </button>
                  )}
                </div>
                <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
                  <div
                    style={{
                      width: "3rem", height: "3rem", borderRadius: "1rem",
                      background: activeColor,
                      border: "1px solid hsl(var(--border))", cursor: "pointer",
                      boxShadow: "0 8px 20px rgba(0,0,0,0.1)",
                      position: "relative", flexShrink: 0,
                      overflow: "hidden"
                    }}
                    onClick={() => {
                      const el = document.getElementById(`color-${c.key}`) as HTMLInputElement | null;
                      if (el) el.click();
                    }}
                  >
                    <input
                      id={`color-${c.key}`}
                      type="color"
                      value={activeColor}
                      onChange={e => updateInv({ customColors: { ...inv.customColors, [c.key]: e.target.value } })}
                      style={{ position: "absolute", opacity: 0, inset: 0, width: "100%", height: "100%", cursor: "pointer", scale: "2" }}
                    />
                  </div>
                  <input
                    type="text"
                    className="input"
                    style={{ paddingLeft: "1.25rem", flex: 1 }}
                    value={inv.customColors?.[c.key as keyof typeof inv.customColors] || ""}
                    onChange={e => updateInv({ customColors: { ...inv.customColors, [c.key]: e.target.value } })}
                    placeholder={tmpl.colors[c.key as keyof typeof tmpl.colors]}
                  />
                </div>
              </div>
            );
          })}
        </div>
        {inv.customColors && Object.keys(inv.customColors).length > 0 && (
          <button type="button" className="btn btn-ghost" style={{ marginTop: "1.5rem", color: "hsl(var(--error))", fontSize: "0.85rem", fontWeight: 700 }} onClick={() => updateInv({ customColors: undefined })}>
            Repor Todas as Cores Padrão
          </button>
        )}
      </div>

      {/* 4. Música de Fundo */}
      <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
        <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", marginBottom: "1.5rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Music size={18} className="grad" /> Trilha Sonora (Música de Fundo)
        </h3>

        <div style={{ display: "flex", flexDirection: "column", gap: "1rem", maxWidth: 500 }}>
          <div style={{ position: "relative", display: "flex", alignItems: "center", gap: "1rem", padding: "1rem", borderRadius: "1rem", background: "hsl(var(--card2))", border: "1px solid hsl(var(--border))" }}>
            <div style={{ width: "3.5rem", height: "3.5rem", borderRadius: "0.75rem", background: "hsl(var(--bg))", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              {uploading === "musicUrl" ? (
                <Loader2 className="spin" size={20} color="hsl(var(--p))" />
              ) : (
                <Music size={20} color={inv.musicUrl && inv.musicUrl !== "none" ? "hsl(var(--p))" : "hsl(var(--fg2))"} />
              )}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: "0.9rem", marginBottom: "0.15rem" }}>
                {inv.musicUrl === "none" ? (
                  "✓ Opção: Sem música"
                ) : inv.musicUrl ? (
                  "Música carregada"
                ) : uploading === "musicUrl" ? (
                  getUploadLabel("musicUrl")
                ) : (
                  "Escolher arquivo MP3"
                )}
              </div>
              <div style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {inv.musicUrl === "none" ? (
                  "Definido como sem trilha sonora"
                ) : inv.musicUrl ? (
                  "Música de fundo ativa"
                ) : (
                  "Formatos aceites: .mp3, .wav"
                )}
              </div>
            </div>
            {inv.musicUrl && (
              <button type="button" onClick={() => updateInv({ musicUrl: "" })} style={{ padding: "0.5rem", borderRadius: "0.5rem", background: "none", border: "none", color: "hsl(var(--error))", cursor: "pointer", zIndex: 10 }}>
                <Trash2 size={18} />
              </button>
            )}
            {!inv.musicUrl && !uploading && (
              <input type="file" accept="audio/*" onChange={e => handleAudioUpload(e, "musicUrl")}
                style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer" }} />
            )}
          </div>

          {inv.musicUrl !== "none" ? (
            <button
              type="button"
              onClick={() => updateInv({ musicUrl: "none" })}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                background: "none",
                border: "none",
                color: "hsl(var(--fg2))",
                fontSize: "0.85rem",
                cursor: "pointer",
                fontWeight: 600,
                padding: "0.25rem 0.5rem",
                alignSelf: "flex-start"
              }}
            >
              <div style={{ width: 16, height: 16, borderRadius: "4px", border: "2px solid hsl(var(--border))", display: "flex", alignItems: "center", justifyContent: "center" }} />
              Prefiro não ter música no meu convite
            </button>
          ) : (
            <button
              type="button"
              onClick={() => updateInv({ musicUrl: "" })}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                background: "none",
                border: "none",
                color: "hsl(var(--p))",
                fontSize: "0.85rem",
                cursor: "pointer",
                fontWeight: 700,
                padding: "0.25rem 0.5rem",
                alignSelf: "flex-start"
              }}
            >
              <div style={{ width: 16, height: 16, borderRadius: "4px", background: "hsl(var(--p))", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Check size={10} color="white" />
              </div>
              Prefiro não ter música no meu convite
            </button>
          )}
        </div>
      </div>

      {/* 5. Galeria de Fotos */}
      <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem", flexWrap: "wrap", gap: "0.75rem" }}>
          <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", margin: 0, display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <Sparkles size={18} className="grad" /> Galeria de Fotos
          </h3>
          <button type="button" className="btn btn-primary" style={{ padding: "0.5rem 1rem", fontSize: "0.8rem", color: "white" }} onClick={() => {
            const el = document.getElementById("gal-up") as HTMLInputElement | null;
            if (el) el.click();
          }}>
            {uploading === "gallery" ? <><Loader2 size={14} className="spin" /> <span style={{ marginLeft: 6 }}>{getUploadLabel("gallery")}</span></> : <><Plus size={14} /> <span className="hide-mobile">Adicionar Foto</span></>}
          </button>
          <input id="gal-up" type="file" accept="image/*" style={{ display: "none" }} onChange={e => handleFileSelect(e, "gallery")} />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: "1rem" }}>
          {inv.galleryImages?.map((url, i) => (
            <div key={i} style={{ position: "relative", aspectRatio: "1", borderRadius: "1rem", overflow: "hidden", border: "1px solid hsl(var(--border))" }}>
              <img src={url} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              <button type="button" onClick={() => removeGalleryImage(i)} style={{ position: "absolute", top: "0.5rem", right: "0.5rem", background: "rgba(0,0,0,0.5)", color: "white", border: "none", borderRadius: "50%", width: "1.5rem", height: "1.5rem", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Trash2 size={12} />
              </button>
            </div>
          ))}
          {(!inv.galleryImages || inv.galleryImages.length === 0) && (
            <div style={{ gridColumn: "1/-1", padding: "3rem", textAlign: "center", color: "hsl(var(--fg2))", border: "2px dashed hsl(var(--border))", borderRadius: "1rem" }}>
              Nenhuma foto na galeria.
            </div>
          )}
        </div>
      </div>

      {/* 6. Efeitos & Animações */}
      <div className="auth-card" style={{ maxWidth: "none", width: "100%", padding: "2rem" }}>
        <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", marginBottom: "0.5rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <Sparkles size={18} className="grad" /> Efeitos & Animações
        </h3>
        <p style={{ fontSize: "0.82rem", color: "hsl(var(--fg2))", marginBottom: "1.5rem" }}>
          Ative um efeito especial para dar um toque mágico ao vosso convite digital.
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "2rem" }}>
          <div className="field">
            <label className="label">Efeito Especial (Overlay)</label>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              {[
                { id: 'none', label: 'Nenhum 🚫' },
                { id: 'petals', label: 'Pétalas 🌸' },
                { id: 'confetti', label: 'Confettis 🎉' }
              ].map(e => {
                const isSelected = (inv.specialEffect || tmpl.styles.specialEffect || 'none') === e.id;
                return (
                  <button
                    key={e.id}
                    type="button"
                    className={`btn ${isSelected ? "btn-primary" : "btn-ghost"}`}
                    style={{
                      flex: 1,
                      minWidth: "140px",
                      padding: "0.8rem",
                      fontSize: "0.85rem",
                      color: isSelected ? "white" : undefined,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "0.35rem"
                    }}
                    onClick={() => updateInv({ specialEffect: e.id as any })}
                  >
                    {e.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
            </div>
          </div>
  );
}
