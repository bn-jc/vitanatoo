import { getSession } from "@/lib/session";
import ReturnToAdminButton from "./ReturnToAdminButton";

/**
 * On every owner page while an admin is acting as a customer
 * (src/lib/admin-acting.ts): whose account this is, and the way back.
 */
export default async function ActingAsBanner() {
  const session = await getSession();
  if (!session?.admin) return null;
  const who = session.user.name || session.user.phone;
  return (
    <div role="status" style={{ position: "sticky", top: 0, zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", gap: "0.75rem", flexWrap: "wrap", padding: "0.55rem 1rem", background: "#FDE68A", color: "#1a1a1a", fontSize: "0.88rem", fontWeight: 600, textAlign: "center" }}>
      <span>Está na conta de <strong>{who}</strong>, como administração. O que mudar fica no convite do cliente.</span>
      <ReturnToAdminButton />
    </div>
  );
}
