"use client";
import React from "react";
import Link from "next/link";
import { Home, Users, MessageSquare, BookOpen, Settings, ArrowLeft } from "lucide-react";
import Portal from "@/components/ui/Portal";
import { invitationNames } from "@/lib/couple-names";
import type { Invitation } from "@/lib/invitations";

/** The five places of an invitation's dashboard, the same everywhere. */
export type InvitationArea = "home" | "guests" | "messages" | "mural" | "edit";

export function invitationAreas(id: string): { key: InvitationArea; label: string; href: string; icon: React.ElementType }[] {
  return [
    { key: "home", label: "Início", href: `/dashboard/${id}`, icon: Home },
    { key: "guests", label: "Convidados", href: `/dashboard/${id}/guests`, icon: Users },
    { key: "messages", label: "Mensagens", href: `/dashboard/${id}/guests?section=broadcast`, icon: MessageSquare },
    { key: "mural", label: "Mural", href: `/dashboard/${id}/messages`, icon: BookOpen },
    { key: "edit", label: "Editar", href: `/dashboard/${id}/settings`, icon: Settings },
  ];
}

interface NavProps {
  id: string;
  active: InvitationArea;
  /** Lets a page intercept leaving (e.g. Settings, to save first). Call e.preventDefault() to stop the link. */
  onNavigate?: (e: React.MouseEvent, href: string) => void;
}

/** Phones: the bottom bar with the five places (portalled, so it stays fixed whatever wraps the page). */
export function InvitationBottomNav({ id, active, onNavigate }: NavProps) {
  return (
    <Portal>
      <nav className="bottom-nav" aria-label="Convite">
        {invitationAreas(id).map(({ key, label, href, icon: Icon }) => (
          <Link
            key={key}
            href={href}
            className={`bottom-nav-item${active === key ? " active" : ""}`}
            aria-current={active === key ? "page" : undefined}
            onClick={onNavigate ? (e) => onNavigate(e, href) : undefined}
          >
            <Icon size={20} />
            <span>{label}</span>
          </Link>
        ))}
      </nav>
    </Portal>
  );
}

interface InvitationHeaderProps extends NavProps {
  inv: Pick<Invitation, "groomName" | "brideName" | "nameOrder">;
  /** This page's own buttons on the right (publish, save, view…). */
  actions?: React.ReactNode;
  /** False where the page has a heading of its own. */
  heading?: boolean;
}

/**
 * The header every page of an invitation shares: back to all invitations
 * and the couple's names on the left, the five places in the middle (on
 * desktop; phones get the bottom bar), and the page's own actions on the right.
 */
export default function InvitationHeader({ id, inv, active, actions, onNavigate, heading = true }: InvitationHeaderProps) {
  return (
    <>
      <a
        href="#conteudo"
        className="skip-link"
        onClick={(e) => {
          e.preventDefault(); // focus only: an address step would sit in the way of "back"
          const main = document.querySelector("main");
          main?.setAttribute("tabindex", "-1");
          main?.focus();
        }}
      >
        Saltar para o conteúdo
      </a>
      {/* What the page is, for a screen reader: sighted people have the marked place in the menu. */}
      {heading && <h1 className="sr-only">{invitationAreas(id).find((a) => a.key === active)?.label}, {invitationNames(inv)}</h1>}
      <header className="dash-header">
        <div className="dash-header-inner inv-header-inner">
          <div className="inv-header-brand">
            <Link
              href="/dashboard"
              className="btn btn-ghost btn-sm"
              style={{ flexShrink: 0 }}
              title="Os seus convites"
              aria-label="Os seus convites"
              onClick={onNavigate ? (e) => onNavigate(e, "/dashboard") : undefined}
            >
              <ArrowLeft size={15} />
            </Link>
            <span className="inv-header-names">{invitationNames(inv)}</span>
          </div>
          <nav className="inv-top-nav" aria-label="Convite">
            {invitationAreas(id).map(({ key, label, href, icon: Icon }) => (
              <Link
                key={key}
                href={href}
                className={`inv-top-nav-item${active === key ? " active" : ""}`}
                aria-current={active === key ? "page" : undefined}
                title={label}
                onClick={onNavigate ? (e) => onNavigate(e, href) : undefined}
              >
                <Icon size={16} />
                <span>{label}</span>
              </Link>
            ))}
          </nav>
          <div className="inv-header-actions">{actions}</div>
        </div>
      </header>
      <InvitationBottomNav id={id} active={active} onNavigate={onNavigate} />
    </>
  );
}
