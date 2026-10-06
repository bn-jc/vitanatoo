"use client";
import React from "react";
import Link from "next/link";
import { Home, Users, MessageSquare, BookOpen, Settings, ArrowLeft } from "lucide-react";
import Portal from "@/components/ui/Portal";
import { formatCoupleNames } from "@/lib/couple-names";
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
}

/**
 * The header every page of an invitation shares: back to all invitations
 * and the couple's names on the left, the five places in the middle (on
 * desktop; phones get the bottom bar), and the page's own actions on the right.
 */
export default function InvitationHeader({ id, inv, active, actions, onNavigate }: InvitationHeaderProps) {
  return (
    <>
      <header className="dash-header">
        <div className="dash-header-inner inv-header-inner">
          <div className="inv-header-brand">
            <Link
              href="/dashboard"
              className="btn btn-ghost"
              style={{ padding: "0.5rem 0.75rem", fontSize: "0.875rem", flexShrink: 0 }}
              title="Os seus convites"
              aria-label="Os seus convites"
              onClick={onNavigate ? (e) => onNavigate(e, "/dashboard") : undefined}
            >
              <ArrowLeft size={15} />
            </Link>
            <span className="inv-header-names">{formatCoupleNames(inv.groomName, inv.brideName, inv.nameOrder, "bride-first")}</span>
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
