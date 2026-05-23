"use client";
import { useState, useEffect } from "react";
import { Loader2, Users, Search, CheckCircle, Phone, Heart } from "lucide-react";

interface Guest {
  id: string;
  name: string;
  phone: string | null;
  count: number;
  status: string;
  createdAt: string;
  invitation: {
    title: string;
    brideName: string;
    groomName: string;
  };
}

export function GuestsTab() {
  const [guests, setGuests] = useState<Guest[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    loadGuests();
  }, []);

  const loadGuests = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/guests?status=CONFIRMED");
      if (res.ok) {
        const data = await res.json();
        setGuests(data.guests || []);
      }
    } catch (err) {
      console.error("Failed to fetch guests:", err);
    } finally {
      setLoading(false);
    }
  };

  const filteredGuests = guests.filter(g => 
    g.name.toLowerCase().includes(search.toLowerCase()) || 
    (g.phone && g.phone.includes(search)) ||
    g.invitation?.title?.toLowerCase().includes(search.toLowerCase())
  );

  const totalConfirmedCount = guests.reduce((acc, g) => acc + g.count, 0);

  if (loading) {
    return (
      <div className="anim-up" style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "30vh", gap: "1rem" }}>
        <Loader2 className="spin" size={32} style={{ color: "hsl(var(--p))" }} />
      </div>
    );
  }

  return (
    <div className="anim-up">
      {/* Stats Summary */}
      <div style={{ display: "flex", gap: "1.5rem", marginBottom: "2rem", flexWrap: "wrap" }}>
        <div style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "1.25rem", padding: "1.5rem", flex: 1, minWidth: 200, display: "flex", alignItems: "center", gap: "1rem" }}>
          <div style={{ background: "hsl(200 80% 50%/0.1)", color: "hsl(200 80% 50%)", padding: "1rem", borderRadius: "1rem" }}>
            <CheckCircle size={24} />
          </div>
          <div>
            <div style={{ fontSize: "0.85rem", color: "hsl(var(--fg2))", fontWeight: 600 }}>Total de Confirmados (Famílias)</div>
            <div style={{ fontSize: "1.75rem", fontWeight: 800 }}>{guests.length}</div>
          </div>
        </div>
        <div style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "1.25rem", padding: "1.5rem", flex: 1, minWidth: 200, display: "flex", alignItems: "center", gap: "1rem" }}>
          <div style={{ background: "hsl(var(--p)/0.1)", color: "hsl(var(--p))", padding: "1rem", borderRadius: "1rem" }}>
            <Users size={24} />
          </div>
          <div>
            <div style={{ fontSize: "0.85rem", color: "hsl(var(--fg2))", fontWeight: 600 }}>Total de Pessoas (Cabeças)</div>
            <div style={{ fontSize: "1.75rem", fontWeight: 800 }}>{totalConfirmedCount}</div>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div style={{ display: "flex", marginBottom: "1.5rem" }}>
        <div className="search-input-wrapper" style={{ position: "relative", flex: 1, maxWidth: 650 }}>
          <Search size={16} style={{ position: "absolute", left: "1rem", top: "50%", transform: "translateY(-50%)", color: "hsl(var(--fg2))" }} />
          <input
            type="text" placeholder="Procurar convidados por nome, telemóvel ou título do convite..."
            value={search} onChange={e => setSearch(e.target.value)}
            style={{ width: "100%", padding: "0.75rem 1rem 0.75rem 2.75rem", background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "999px", color: "hsl(var(--fg))", fontFamily: "var(--font)", fontSize: "0.95rem", outline: "none" }}
          />
        </div>
      </div>

      {/* Guests List */}
      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        {filteredGuests.length === 0 ? (
          <div style={{ textAlign: "center", padding: "3rem", color: "hsl(var(--fg2))" }}>
            Nenhum convidado confirmado encontrado.
          </div>
        ) : (
          filteredGuests.map(g => (
            <div key={g.id} className="guest-row" style={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "1.5rem", overflow: "hidden", padding: "1.25rem 1.5rem", display: "flex", alignItems: "center", gap: "1.5rem", flexWrap: "wrap" }}>
              <div style={{ width: "3rem", height: "3rem", borderRadius: "50%", background: "hsl(145 60% 50%/0.1)", color: "hsl(145 60% 50%)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.2rem", fontWeight: 700, flexShrink: 0 }}>
                {g.name.charAt(0).toUpperCase()}
              </div>
              
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.25rem" }}>
                  <h3 style={{ fontWeight: 700, fontSize: "1.05rem" }}>{g.name}</h3>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem", fontSize: "0.7rem", fontWeight: 800, background: "hsl(145 60% 50%/0.1)", color: "hsl(145 60% 50%)", padding: "0.2rem 0.5rem", borderRadius: "999px" }}>
                    <CheckCircle size={12} /> Confirmado
                  </span>
                </div>
                <div style={{ color: "hsl(var(--fg2))", fontSize: "0.85rem", display: "flex", gap: "1rem", flexWrap: "wrap" }}>
                  {g.phone && <span style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}><Phone size={12} /> {g.phone}</span>}
                  <span style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}><Users size={12} /> {g.count} pessoa(s)</span>
                </div>
              </div>

              <div style={{ flex: 1, minWidth: 250, borderLeft: "1px solid hsl(var(--border))", paddingLeft: "1.5rem" }} className="hide-mobile">
                <div style={{ fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 600, color: "hsl(var(--fg2))", marginBottom: "0.2rem" }}>
                  Evento Associado
                </div>
                <div style={{ fontWeight: 600, fontSize: "0.95rem", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                  <Heart size={14} color="hsl(var(--p))" /> {g.invitation?.title || `${g.invitation?.brideName} & ${g.invitation?.groomName}`}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
