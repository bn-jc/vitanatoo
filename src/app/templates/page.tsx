"use client";
import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Heart, Search, ArrowLeft, ArrowRight, Check, Sparkles, X, Maximize2, Calendar, MapPin } from "lucide-react";
import { TEMPLATES, CATEGORIES, type Category, type Template } from "@/lib/templates";
import { getInvitation, saveInvitation } from "@/lib/invitations";
import Link from "next/link";
import { useInstance } from "@/lib/InstanceContext";
import { buildSalesContactUrl } from "@/lib/instance-mode";
import { trackSalesContact } from "@/lib/posthog-client";

export default function TemplatesPage() {
  return (
    <Suspense fallback={
      <div style={{ minHeight: "100vh", background: "hsl(var(--bg))", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div className="brand-icon spin" style={{ width: "3.5rem", height: "3.5rem" }}>
          <Heart fill="white" color="white" size={24} />
        </div>
      </div>
    }>
      <TemplatesContent />
    </Suspense>
  );
}

function TemplatesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const invId = searchParams.get("invId");
  const instance = useInstance();
  const isMarketing = instance.mode === "marketing";
  // Marketing mode with no SALES_WHATSAPP/SALES_EMAIL configured: nothing to choose into.
  const canChoose = !isMarketing || buildSalesContactUrl(instance.sales, "") !== null;
  const chooseLabel = isMarketing ? "Quero este Modelo" : "Usar este Template";
  const [search, setSearch] = useState("");
  const [cat, setCat] = useState<Category | "Todos">("Todos");
  const [selected, setSelected] = useState<string | null>(null);
  const [previewTemplate, setPreviewTemplate] = useState<Template | null>(null);

  const filtered = TEMPLATES.filter(t => {
    const matchCat = cat === "Todos" || t.category === cat;
    const matchSearch = t.name.toLowerCase().includes(search.toLowerCase()) || t.category.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const choose = async () => {
    if (!selected) return;

    // Brand site (vitana.rsvp): no owner/dashboard here — ask us for it.
    if (isMarketing) {
      const name = TEMPLATES.find((t) => t.id === selected)?.name ?? selected;
      const href = buildSalesContactUrl(instance.sales, `Olá! Gostaria do modelo ${name} para o nosso casamento.`);
      if (href) {
        trackSalesContact("templates", { templateId: selected });
        window.open(href, "_blank", "noopener,noreferrer");
      }
      return;
    }
    
    if (invId) {
      const inv = await getInvitation(invId);
      if (inv) {
        inv.templateId = selected;
        await saveInvitation(inv);
        router.push(`/dashboard/${invId}`);
        return;
      }
    }

    // If no invId, it might be from onboarding or similar
    router.push("/dashboard");
  };

  return (
    <div style={{ minHeight: "100vh", background: "hsl(var(--bg))", color: "hsl(var(--fg))" }}>
      <div className="mesh-bg" />

      {/* Header */}
      <header className="nav">
        <div className="nav-inner">
          <Link href={isMarketing ? "/" : invId ? `/dashboard/${invId}` : "/dashboard"} className="btn btn-ghost" style={{ textDecoration: "none" }}>
            <ArrowLeft size={16} /> Voltar
          </Link>
          {selected && canChoose && (
            <button className="btn btn-primary" style={{ color: "white" }} onClick={choose}>
              {chooseLabel} <ArrowRight size={18} />
            </button>
          )}
        </div>
      </header>

      <main className="templates-main">
        {/* Title */}
        <div style={{ textAlign: "center", marginBottom: "3rem" }}>
          <div className="section-eyebrow" style={{ marginBottom: "1rem" }}>
            <Sparkles size={13} /> {TEMPLATES.length} Templates Disponíveis
          </div>
          <h1 style={{ fontFamily: "var(--serif)", fontSize: "clamp(2rem,5vw,3.5rem)", fontWeight: 700, marginBottom: "1rem" }}>
            Escolha o seu <span className="grad">Template</span>
          </h1>
          <p style={{ color: "hsl(var(--fg2))", fontSize: "1.1rem", maxWidth: 500, margin: "0 auto" }}>
            Cada template tem cores, tipografia e layout únicos. Pode mudar a qualquer momento.
          </p>
        </div>

        {/* Controls */}
        <div className="templates-controls">
          {/* Search */}
          <div style={{ position: "relative", flex: 1, minWidth: 200 }}>
            <Search size={16} style={{ position: "absolute", left: "1rem", top: "50%", transform: "translateY(-50%)", color: "hsl(var(--fg2))" }} />
            <input
              type="text" placeholder="Pesquisar..."
              value={search} onChange={e => setSearch(e.target.value)}
              style={{ width: "100%", padding: "0.85rem 1.25rem 0.85rem 2.75rem", background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "999px", color: "hsl(var(--fg))", fontFamily: "var(--font)", fontSize: "16px", outline: "none", transition: "all 0.2s" }}
            />
          </div>
          {/* Category filters */}
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            {(["Todos", ...CATEGORIES] as const).map(c => (
              <button key={c} onClick={() => setCat(c)}
                style={{ padding: "0.6rem 1.25rem", borderRadius: "999px", border: "1px solid", fontFamily: "var(--font)", fontWeight: 600, fontSize: "0.875rem", cursor: "pointer", transition: "all 0.2s",
                  background: cat === c ? "linear-gradient(135deg,hsl(var(--p)),hsl(var(--p2)))" : "hsl(var(--card))",
                  borderColor: cat === c ? "transparent" : "hsl(var(--border))",
                  color: cat === c ? "white" : "hsl(var(--fg2))"
                }}>
                {c}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        <div className="templates-grid">
          {filtered.map(t => (
            <TemplateCard 
              key={t.id} 
              template={t} 
              selected={selected === t.id} 
              onSelect={() => setSelected(t.id)} 
              onPreview={() => setPreviewTemplate(t)}
            />
          ))}
        </div>

        {/* Live Preview Modal */}
        {previewTemplate && (
          <div className="template-modal" onClick={() => setPreviewTemplate(null)}>
            {/* Floating Top-Right Close Button */}
            <button 
              onClick={() => setPreviewTemplate(null)}
              style={{
                position: "absolute",
                top: "1.5rem",
                right: "1.5rem",
                zIndex: 1010,
                background: "rgba(0,0,0,0.5)",
                backdropFilter: "blur(10px)",
                border: "1px solid rgba(255,255,255,0.15)",
                color: "white",
                width: "2.75rem",
                height: "2.75rem",
                borderRadius: "50%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                boxShadow: "0 10px 25px rgba(0,0,0,0.3)"
              }}
              className="template-modal-close-btn"
            >
              <X size={20} />
            </button>

            <div 
              className="template-modal-container anim-scale"
              style={{ background: previewTemplate.colors.bg, border: `1px solid ${previewTemplate.colors.primary}20` }}
              onClick={e => e.stopPropagation()}
            >
              {/* Left Side: Mock Page */}
              <div className="template-modal-preview" style={{ color: previewTemplate.colors.text }}>
                <div style={{ width: "100%", maxWidth: 500 }}>
                  {/* Mock Splash */}
                  <div style={{ textAlign: "center", marginBottom: "3rem" }}>
                    <div style={{ width: 100, height: 100, borderRadius: previewTemplate.styles.photoShape === 'circle' ? '50%' : '2rem', background: `linear-gradient(135deg, ${previewTemplate.colors.primary}40, ${previewTemplate.colors.secondary}20)`, border: `2px solid ${previewTemplate.colors.primary}30`, margin: "0 auto 1.5rem", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <Heart fill={previewTemplate.colors.primary} color={previewTemplate.colors.primary} size={32} style={{ opacity: 0.5 }} />
                    </div>
                    <h2 style={{ fontFamily: previewTemplate.fonts.heading, fontSize: "clamp(2rem, 8vw, 3rem)", fontWeight: 700, marginBottom: "0.5rem", whiteSpace: "normal", wordBreak: "break-word", lineHeight: 1.2 }}>Sheila &amp; Nélson</h2>
                    <div style={{ fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "0.2em", color: previewTemplate.colors.primary, fontWeight: 800 }}>19 de Dezembro, 2026</div>
                  </div>

                  {/* Mock Intro */}
                  <div style={{ textAlign: "center", color: previewTemplate.colors.muted, fontSize: "clamp(0.95rem, 4.5vw, 1.15rem)", fontStyle: "italic", lineHeight: 1.6, marginBottom: "2.5rem" }}>
                    &ldquo;O nosso amor é a nossa maior aventura. Convidamo-vos a celebrar connosco o início deste novo capítulo.&rdquo;
                  </div>

                  {/* Mock Info */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: "1.25rem", textAlign: "center" }}>
                    <div>
                      <Calendar size={22} color={previewTemplate.colors.primary} style={{ marginBottom: "0.5rem", display: "inline-block" }} />
                      <div style={{ fontWeight: 800, fontSize: "0.85rem" }}>CERIMÓNIA</div>
                      <div style={{ fontSize: "0.8rem", opacity: 0.8 }}>14:30 • Igreja de Santo António</div>
                    </div>
                    <div>
                      <MapPin size={22} color={previewTemplate.colors.primary} style={{ marginBottom: "0.5rem", display: "inline-block" }} />
                      <div style={{ fontWeight: 800, fontSize: "0.85rem" }}>RECEÇÃO</div>
                      <div style={{ fontSize: "0.8rem", opacity: 0.8 }}>18:00 • Quinta das Flores</div>
                    </div>
                  </div>

                  {/* Mock RSVP */}
                  <div style={{ marginTop: "3rem", textAlign: "center" }}>
                    <div style={{ padding: "0.75rem 2rem", background: previewTemplate.colors.primary, color: "white", borderRadius: "999px", fontWeight: 700, fontSize: "0.95rem", display: "inline-block", boxShadow: `0 10px 20px ${previewTemplate.colors.primary}30` }}>
                      Confirmar Presença
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Side: Sidebar */}
              <div className="template-modal-sidebar">
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "2rem" }}>
                    <div>
                      <h3 style={{ fontSize: "1.75rem", fontWeight: 800, marginBottom: "0.25rem" }}>{previewTemplate.name}</h3>
                      <div style={{ color: "hsl(var(--fg2))", fontWeight: 700, textTransform: "uppercase", fontSize: "0.8rem", letterSpacing: "0.1em" }}>{previewTemplate.category}</div>
                    </div>
                    <button 
                      onClick={() => setPreviewTemplate(null)} 
                      className="template-modal-sidebar-close"
                      style={{ background: "rgba(0,0,0,0.1)", border: "none", width: "2.5rem", height: "2.5rem", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
                    >
                      <X size={20} />
                    </button>
                  </div>

                  <p style={{ color: "hsl(var(--fg2))", lineHeight: 1.6, marginBottom: "2.5rem" }}>
                    Este template apresenta uma estética {previewTemplate.category.toLowerCase()}, focada em {previewTemplate.fonts.heading.split(' ')[0]} e uma paleta de cores harmoniosa entre {previewTemplate.colors.primary} e {previewTemplate.colors.secondary}.
                  </p>

                  <div style={{ display: "grid", gap: "1.25rem" }}>
                    <div>
                      <div style={{ fontSize: "0.8rem", fontWeight: 800, color: "hsl(var(--fg2))", textTransform: "uppercase", marginBottom: "0.75rem" }}>Paleta de Cores</div>
                      <div style={{ display: "flex", gap: "0.75rem" }}>
                        {[previewTemplate.colors.primary, previewTemplate.colors.secondary, previewTemplate.colors.accent, previewTemplate.colors.bg].map((c, i) => (
                          <div key={i} style={{ width: 40, height: 40, borderRadius: "0.75rem", background: c, border: "1px solid rgba(0,0,0,0.1)", boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }} />
                        ))}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: "0.8rem", fontWeight: 800, color: "hsl(var(--fg2))", textTransform: "uppercase", marginBottom: "0.75rem" }}>Tipografia</div>
                      <div style={{ fontFamily: previewTemplate.fonts.heading, fontSize: "1.5rem", marginBottom: "0.25rem" }}>Aa Bb Cc</div>
                      <div style={{ fontSize: "0.9rem", opacity: 0.6 }}>{previewTemplate.fonts.heading}</div>
                    </div>
                  </div>
                </div>

                <div style={{ display: "grid", gap: "1rem" }}>
                  <button 
                    className="btn btn-primary" 
                    style={{ color: "white", padding: "1.25rem", fontSize: "1rem" }}
                    onClick={() => { setSelected(previewTemplate.id); setPreviewTemplate(null); }}
                  >
                    Selecionar este Template <ArrowRight size={20} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {filtered.length === 0 && (
          <div style={{ textAlign: "center", padding: "5rem 2rem", color: "hsl(var(--fg2))" }}>
            <Search size={40} style={{ margin: "0 auto 1rem", opacity: 0.3 }} />
            <p style={{ fontWeight: 600 }}>Nenhum template encontrado</p>
          </div>
        )}

        {/* Sticky bottom bar when selected */}
        {selected && (() => {
          const t = TEMPLATES.find(x => x.id === selected)!;
          return (
            <div className="templates-sticky-bar">
              <div style={{ display: "flex", alignItems: "center", gap: "1.5rem" }}>
                <div style={{ width: 24, height: 24, borderRadius: "50%", background: `linear-gradient(135deg, ${t.colors.primary}, ${t.colors.secondary})`, flexShrink: 0 }} />
                <div>
                  <span style={{ fontWeight: 700, marginRight: "0.5rem" }}>{t.name}</span>
                  <span style={{ color: "hsl(var(--fg2))", fontSize: "0.875rem" }}>{t.category}</span>
                </div>
              </div>
              {canChoose && (
                <button className="btn btn-primary" style={{ color: "white", padding: "0.65rem 1.75rem" }} onClick={choose}>
                  {chooseLabel} <ArrowRight size={16} />
                </button>
              )}
            </div>
          );
        })()}
      </main>
    </div>
  );
}

function TemplateCard({ template: t, selected, onSelect, onPreview }: { template: Template; selected: boolean; onSelect: () => void; onPreview: () => void }) {
  return (
    <div
      onClick={onSelect}
      className={`template-card${selected ? " selected" : ""}`}
      style={{
        borderColor: selected ? t.colors.primary : "hsl(var(--border))",
        boxShadow: selected ? `0 20px 50px ${t.colors.primary}40` : undefined,
      }}
    >
      {/* Tag */}
      {t.tag && (
        <div style={{ position: "absolute", top: "0.75rem", left: "0.75rem", zIndex: 10, background: t.colors.primary, color: "white", fontSize: "0.65rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", padding: "0.25rem 0.75rem", borderRadius: "999px" }}>
          {t.tag}
        </div>
      )}
      {/* Selected check */}
      {selected && (
        <div style={{ position: "absolute", top: "0.75rem", right: "0.75rem", zIndex: 10, width: "1.75rem", height: "1.75rem", background: t.colors.primary, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Check size={13} color="white" />
        </div>
      )}

      {/* Preview canvas */}
      <div style={{ height: 220, background: t.colors.bg, padding: "1.25rem", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "0.5rem", position: "relative", overflow: "hidden" }}>
        {/* Background accent */}
        <div style={{ position: "absolute", width: 200, height: 200, borderRadius: "50%", background: t.colors.primary, opacity: 0.08, top: -60, right: -60 }} />

        {/* Mock photo circles */}
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.25rem" }}>
          <div style={{ width: 44, height: 54, borderRadius: "0.75rem", background: `${t.colors.primary}30`, border: `2px solid ${t.colors.primary}50`, transform: "rotate(-4deg)" }} />
          <div style={{ width: 28, height: 28, borderRadius: "50%", background: t.colors.primary, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <Heart fill="white" color="white" size={12} />
          </div>
          <div style={{ width: 44, height: 54, borderRadius: "0.75rem", background: `${t.colors.secondary}30`, border: `2px solid ${t.colors.secondary}50`, transform: "rotate(4deg)" }} />
        </div>

        {/* Mock title */}
        <div style={{ fontFamily: t.fonts.heading, color: t.colors.text, fontSize: "1.3rem", fontWeight: 700, textAlign: "center", lineHeight: 1.1 }}>
          Casamento
        </div>
        <div style={{ fontFamily: t.fonts.body, color: t.colors.primary, fontSize: "0.75rem", fontWeight: 700 }}>
          Sheila & Nélson
        </div>
        <div style={{ fontFamily: t.fonts.body, color: t.colors.muted, fontSize: "0.65rem" }}>
          19 Dezembro 2026
        </div>

        {/* Mock RSVP button */}
        <div style={{ marginTop: "0.5rem", padding: "0.4rem 1rem", background: t.colors.primary, color: "white", borderRadius: "999px", fontSize: "0.6rem", fontWeight: 800, boxShadow: `0 8px 16px ${t.colors.primary}30` }}>
          Confirmar Presença
        </div>

        {/* Mobile-visible Preview Button */}
        <button
          onClick={(e) => { e.stopPropagation(); onPreview(); }}
          style={{
            position: "absolute",
            bottom: "0.75rem",
            right: "0.75rem",
            zIndex: 10,
            background: "rgba(255, 255, 255, 0.95)",
            color: "black",
            border: "none",
            borderRadius: "999px",
            padding: "0.35rem 0.75rem",
            fontSize: "0.7rem",
            fontWeight: 800,
            display: "flex",
            alignItems: "center",
            gap: "0.25rem",
            boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
            cursor: "pointer"
          }}
          className="mobile-preview-btn"
        >
          <Maximize2 size={11} /> Ver
        </button>

        {/* Hover overlay for preview — purely visual (pointer-events: none) so
            clicks pass through to the card's own onSelect; only the pill
            itself is clickable, and only it opens the preview. */}
        <div className="template-card-overlay" style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", opacity: 0, transition: "opacity 0.2s", pointerEvents: "none" }}>
           <div
             style={{ background: "white", color: "black", padding: "0.75rem 1.25rem", borderRadius: "999px", fontSize: "0.85rem", fontWeight: 700, display: "flex", alignItems: "center", gap: "0.5rem", transform: "translateY(10px)", transition: "transform 0.2s", pointerEvents: "auto", cursor: "pointer" }}
             className="overlay-btn"
             onClick={(e) => { e.stopPropagation(); onPreview(); }}
           >
             <Maximize2 size={16} /> Live Preview
           </div>
        </div>
      </div>
      {/* Card footer */}
      <div style={{ background: "hsl(var(--card))", padding: "0.875rem 1rem", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: "0.9rem" }}>{t.name}</div>
          <div style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))" }}>{t.category}</div>
        </div>
        <div style={{ display: "flex", gap: "0.3rem" }}>
          {[t.colors.primary, t.colors.secondary, t.colors.accent].map((c, i) => (
            <div key={i} style={{ width: 14, height: 14, borderRadius: "50%", background: c, border: "1px solid rgba(255,255,255,0.1)" }} />
          ))}
        </div>
      </div>
    </div>
  );
}
