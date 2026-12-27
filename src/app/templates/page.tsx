"use client";
import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, ExternalLink } from "lucide-react";
import { templatesFor, type Template } from "@/lib/templates";
import { switchTemplate } from "@/lib/template-setup";
import { DEMO_INVITATIONS } from "@/lib/demo-invitations";
import { getInvitation, saveInvitation } from "@/lib/invitations";
import { useInstance } from "@/lib/InstanceContext";
import { buildSalesContactUrl, getLandingContactMessage } from "@/lib/instance-mode";
import { authPath } from "@/lib/safe-next-path";
import { trackSalesContact } from "@/lib/posthog-client";
import DemoScreens from "@/components/templates/DemoScreens";
import TemplateMiniPreview from "@/components/templates/TemplateMiniPreview";
import BrandNav from "@/components/marketing/BrandNav";
import ThemeToggle from "@/components/ui/ThemeToggle";

// The gallery shows wedding templates; birthday ones are picked when a birthday invitation is made.
const TEMPLATES = templatesFor("wedding");

// Each template's public demo (/demo-mpingo, /demo-marfim), so its card can open
// the real invitation instead of a mock-up.
const DEMO_FOR_TEMPLATE: Record<string, string> = Object.fromEntries(
  Object.entries(DEMO_INVITATIONS).map(([slug, inv]) => [inv.templateId, slug]),
);

export default function TemplatesPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: "100vh", background: "hsl(var(--bg))" }} />}>
      <TemplatesContent />
    </Suspense>
  );
}

/**
 * Who is here decides what choosing does:
 * - `owner`: an owner changing one invitation's template (`?invId=`, from the
 *   dashboard; on a couple's instance also with none, to start a new one).
 * - `sales`: the brand site (marketing), where choosing opens a message to us.
 * - `signup`: the shared app (platform) without an invitation: create the account, then start with the chosen template.
 * - `browse`: the brand site with no sales contact set: the cards only open the demos.
 */
type Visitor = "owner" | "sales" | "signup" | "browse";

function TemplatesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const invId = searchParams.get("invId");
  const instance = useInstance();
  const contactUrl = instance.mode === "marketing" ? buildSalesContactUrl(instance.sales, getLandingContactMessage()) : null;
  const visitor: Visitor =
    instance.mode === "couple" || (instance.mode === "platform" && invId) ? "owner"
    : instance.mode === "platform" ? "signup"
    : contactUrl ? "sales"
    : "browse";

  const [selected, setSelected] = useState<string | null>(null);
  const [current, setCurrent] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The invitation's own template starts out chosen, marked as the current one.
  useEffect(() => {
    if (visitor !== "owner" || !invId) return;
    let live = true;
    getInvitation(invId).then((inv) => {
      if (!live || !inv?.templateId) return;
      setCurrent(inv.templateId);
      setSelected((s) => s ?? inv.templateId ?? null);
    });
    return () => { live = false; };
  }, [visitor, invId]);

  const chosen = TEMPLATES.find((t) => t.id === selected) ?? null;
  const showBar = visitor !== "browse" && chosen !== null && chosen.id !== current;
  const actionLabel = visitor === "owner" ? "Usar este modelo" : visitor === "signup" ? "Criar o meu convite" : "Quero este modelo";

  const choose = async () => {
    if (!chosen) return;
    setError(null);

    if (visitor === "sales") {
      const href = buildSalesContactUrl(instance.sales, `Olá! Gostaria do modelo ${chosen.name} para o nosso casamento.`);
      if (href) {
        trackSalesContact("templates", { templateId: chosen.id });
        window.open(href, "_blank", "noopener,noreferrer");
      }
      return;
    }
    if (visitor === "signup") {
      router.push(authPath("/criar-conta", `/dashboard/new?template=${encodeURIComponent(chosen.id)}`));
      return;
    }

    if (invId) {
      setBusy(true);
      const inv = await getInvitation(invId);
      if (inv) {
        const saved = await saveInvitation({ ...inv, ...switchTemplate(inv, chosen.id) });
        if (saved) {
          router.push(`/dashboard/${invId}`);
          return;
        }
        setBusy(false);
        setError("Não foi possível mudar o modelo. Tentem de novo.");
        return;
      }
      setBusy(false);
    }

    // Not changing an existing invitation (no or unknown invId): start a new
    // one with this template already picked, rather than dropping the choice.
    router.push(`/dashboard/new?template=${encodeURIComponent(chosen.id)}`);
  };

  const backHref = invId ? `/dashboard/${invId}` : "/dashboard";

  return (
    <div style={{ minHeight: "100vh", background: "hsl(var(--bg))", color: "hsl(var(--fg))" }}>
      {/* The brand pages' quiet look (globals.css, html:has(.mkt-root)). */}
      <span className="mkt-root" hidden />

      {visitor === "owner" ? (
        <nav className="nav">
          <div className="nav-inner">
            <Link href={backHref} className="btn btn-ghost" style={{ textDecoration: "none" }}>
              <ArrowLeft size={16} /> Voltar
            </Link>
            <div className="nav-actions"><ThemeToggle /></div>
          </div>
        </nav>
      ) : (
        <BrandNav contactUrl={contactUrl} selfService={visitor === "signup"} />
      )}

      <main className={`templates-main demos-main${showBar ? " has-choice-bar" : ""}`}>
        <header className="demos-head">
          <h1 className="demos-title">{visitor === "owner" ? "Escolham o modelo do convite" : "Escolham o modelo de que mais gostam"}</h1>
          <p className="demos-sub">
            {visitor === "owner"
              ? "O modelo muda as cores, as letras e a disposição, e alguns também a capa, a galeria, o programa e a data. Traz também textos à medida, sem mexer no que já escreveram. As fotografias e os convidados ficam como estão, e podem voltar a mudar quando quiserem."
              : visitor === "browse"
                ? "Cada modelo abre como um convite de exemplo completo."
                : "Toquem num modelo para o escolher. Em \u201cVer exemplo\u201d, abre como o convite que os convidados recebem."}
          </p>
        </header>

        <ul className="templates-grid demos-grid">
          {TEMPLATES.map((t) => (
            <li key={t.id}>
              <TemplateCard
                template={t}
                demoSlug={DEMO_FOR_TEMPLATE[t.id]}
                selectable={visitor !== "browse"}
                selected={selected === t.id}
                isCurrent={current === t.id}
                onSelect={() => { setSelected(t.id); setError(null); }}
              />
            </li>
          ))}
        </ul>
      </main>

      {showBar && chosen && (
        <div className="templates-sticky-bar" role="region" aria-label="Modelo escolhido">
          <div className="templates-sticky-name">
            <strong>{chosen.name}</strong>
            <span>{error ?? chosen.category}</span>
          </div>
          <button type="button" className="btn btn-primary" style={{ color: "white" }} onClick={choose} disabled={busy}>
            {busy ? "A guardar…" : actionLabel} {!busy && <ArrowRight size={16} />}
          </button>
        </div>
      )}
    </div>
  );
}

function TemplateCard({ template: t, demoSlug, selectable, selected, isCurrent, onSelect }: {
  template: Template;
  demoSlug: string | undefined;
  selectable: boolean;
  selected: boolean;
  isCurrent: boolean;
  onSelect: () => void;
}) {
  const body = (
    <>
      <span className="demo-card-preview" aria-hidden="true">
        {demoSlug ? <DemoScreens slug={demoSlug} template={t} /> : <TemplateMiniPreview template={t} names="" date="" />}
      </span>
      <span className="demo-card-foot">
        <span>
          <span className="demo-card-name">{t.name}</span>
          <span className="demo-card-meta">{isCurrent ? `${t.category} · Modelo atual` : t.category}</span>
        </span>
      </span>
      {t.about && <span className="demo-card-about">{t.about}</span>}
    </>
  );

  // With nothing to choose into, the card is simply its demo, as on /demos.
  if (!selectable) {
    return demoSlug
      ? <Link href={`/${demoSlug}`} className="template-card template-card-main">{body}</Link>
      : <div className="template-card template-card-main">{body}</div>;
  }

  return (
    <div className={`template-card${selected ? " selected" : ""}`}>
      <button type="button" className="template-card-main" aria-pressed={selected} onClick={onSelect}>
        {body}
      </button>
      {demoSlug && (
        <a href={`/${demoSlug}`} target="_blank" rel="noopener noreferrer" className="template-card-demo" aria-label={`Ver o exemplo do modelo ${t.name} (abre noutro separador)`}>
          Ver exemplo <ExternalLink size={13} aria-hidden="true" />
        </a>
      )}
      {selected && <span className="template-card-check" aria-hidden="true"><Check size={14} /></span>}
    </div>
  );
}
