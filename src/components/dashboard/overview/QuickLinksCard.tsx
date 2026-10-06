import Link from "next/link";
import { Users, BookOpen, Settings, ChevronRight, MessageSquare } from "lucide-react";

interface QuickLinksCardProps {
  id: string;
  className?: string;
}

const LINKS = [
  { href: "guests", icon: Users, label: "Convidados & Mesas" },
  { href: "guests?section=broadcast", icon: MessageSquare, label: "Enviar Convites" },
  { href: "messages", icon: BookOpen, label: "Mural de Felicitações" },
  { href: "settings", icon: Settings, label: "Configurações" },
];

export default function QuickLinksCard({ id, className }: QuickLinksCardProps) {
  return (
    <div className={`quick-links-card glass${className ? ` ${className}` : ""}`}>
      {LINKS.map(({ href, icon: Icon, label }) => (
        <Link key={href} href={`/dashboard/${id}/${href}`} className="quick-links-item">
          <Icon size={17} />
          <span>{label}</span>
          <ChevronRight size={15} className="quick-links-chevron" />
        </Link>
      ))}
    </div>
  );
}
