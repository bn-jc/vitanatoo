import Link from "next/link";
import { Cake, Heart, Plus, Wine } from "lucide-react";

/** "Criar Novo Convite" on the dashboard home: straight to a wedding or a birthday. */
export default function NewInvitationTile({ index }: { index: number }) {
  return (
    <section className="dh-new" style={{ animationDelay: `${Math.min(index, 6) * 70}ms` }} aria-labelledby="dh-new-title">
      <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
        <span className="dh-new-plus" aria-hidden><Plus size={18} /></span>
        <h2 id="dh-new-title" style={{ margin: 0, fontFamily: "var(--serif)", fontSize: "1.2rem", fontWeight: 700 }}>Criar Novo Convite</h2>
      </div>
      <p style={{ margin: 0, fontSize: "0.88rem", color: "hsl(var(--fg2))", lineHeight: 1.5 }}>
        Um segundo dia do casamento, ou outra festa: cada convite tem os seus convidados, o seu modelo e o seu link.
      </p>
      <div className="dh-new-choices">
        <Link href="/dashboard/new" className="dh-choice">
          <Heart size={18} aria-hidden /> Casamento
        </Link>
        <Link href="/dashboard/new?tipo=aniversario" className="dh-choice">
          <Cake size={18} aria-hidden /> Aniversário
        </Link>
        <Link href="/dashboard/new?tipo=aniversario-de-casamento" className="dh-choice">
          <Wine size={18} aria-hidden /> Aniversário de casamento
        </Link>
      </div>
    </section>
  );
}
