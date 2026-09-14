"use client";
import Link from "next/link";
import { Users, BookOpen, Settings, ExternalLink } from "lucide-react";

interface MobileBottomNavProps {
  invitationId: string;
  inviteId: string;
}

export default function MobileBottomNav({ invitationId, inviteId }: MobileBottomNavProps) {
  return (
    <nav className="bottom-nav">
      <Link href={`/dashboard/${invitationId}/guests`} className="bottom-nav-item">
        <Users size={20} />
        <span>Convidados</span>
      </Link>
      <Link href={`/dashboard/${invitationId}/messages`} className="bottom-nav-item">
        <BookOpen size={20} />
        <span>Mural</span>
      </Link>
      <Link href={`/dashboard/${invitationId}/settings`} className="bottom-nav-item">
        <Settings size={20} />
        <span>Editar</span>
      </Link>
      <button
        className="bottom-nav-item"
        onClick={() => window.open(`/invite/${inviteId}`, "_blank")}
        aria-label="Ver convite"
      >
        <ExternalLink size={20} />
        <span>Ver</span>
      </button>
    </nav>
  );
}
