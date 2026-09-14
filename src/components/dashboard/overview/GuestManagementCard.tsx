import Link from "next/link";
import { Users, ArrowRight } from "lucide-react";
import type { Guest } from "@/lib/invitations";
import { getInitials, getNameHue } from "@/lib/guestAvatar";

interface GuestManagementCardProps {
  id: string;
  guests: Guest[];
  totalGuests: number;
  confirmed: number;
  pending: number;
}

export default function GuestManagementCard({ id, guests, totalGuests, confirmed, pending }: GuestManagementCardProps) {
  const recentGuests = [...guests].slice(-6).reverse();

  return (
    <div className="glass guest-mgmt-card">
      <div className="guest-mgmt-content">
        <div className="guest-mgmt-eyebrow">
          <Users size={16} /> Gestão de Presenças
        </div>
        <h3 style={{ fontFamily: "var(--serif)", fontSize: "2rem", fontWeight: 700, marginBottom: "1rem" }}>Organize os seus Convidados</h3>
        <p style={{ color: "hsl(var(--fg2))", fontSize: "1.1rem", lineHeight: 1.6, marginBottom: "2rem" }}>
          Gira a lista de convidados, controle as confirmações de presença (RSVP) e organize a disposição das mesas do seu casamento em um só lugar.
        </p>

        <div style={{ display: "flex", gap: "1.5rem", marginBottom: "2.5rem" }}>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: "1.5rem", fontWeight: 800 }}>{totalGuests}</div>
            <div style={{ fontSize: "0.7rem", textTransform: "uppercase", color: "hsl(var(--fg2))", fontWeight: 700 }}>Total</div>
          </div>
          <div style={{ width: 1, height: 40, background: "hsl(var(--border))" }} />
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: "1.5rem", fontWeight: 800, color: "hsl(145 60% 50%)" }}>{confirmed}</div>
            <div style={{ fontSize: "0.7rem", textTransform: "uppercase", color: "hsl(var(--fg2))", fontWeight: 700 }}>Confirmados</div>
          </div>
          <div style={{ width: 1, height: 40, background: "hsl(var(--border))" }} />
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: "1.5rem", fontWeight: 800, color: "hsl(var(--p))" }}>{pending}</div>
            <div style={{ fontSize: "0.7rem", textTransform: "uppercase", color: "hsl(var(--fg2))", fontWeight: 700 }}>Pendentes</div>
          </div>
        </div>

        <Link href={`/dashboard/${id}/guests`} className="btn btn-primary" style={{ color: "white", padding: "1rem 2.5rem", fontSize: "1rem" }}>
          Abrir Gestão de Convidados <ArrowRight size={20} />
        </Link>
      </div>

      <div className="guest-mgmt-visual hide-mobile">
        {recentGuests.length > 0 ? (
          <>
            <div className="guest-mgmt-avatar-stack">
              {recentGuests.map((g) => (
                <div
                  key={g.id}
                  className="guest-mgmt-avatar"
                  style={{ background: `linear-gradient(135deg, hsl(${getNameHue(g.name)} 65% 55%), hsl(${(getNameHue(g.name) + 40) % 360} 70% 60%))` }}
                  title={g.name}
                >
                  {getInitials(g.name)}
                </div>
              ))}
            </div>
            <div className="guest-mgmt-visual-caption">
              {totalGuests} {totalGuests === 1 ? "pessoa convidada" : "pessoas convidadas"}
            </div>
          </>
        ) : (
          <>
            <div className="guest-mgmt-visual-icon">
              <Users size={32} />
            </div>
            <div className="guest-mgmt-visual-caption">Ainda sem convidados</div>
          </>
        )}
      </div>
    </div>
  );
}
