"use client";
import { useState } from "react";

/** "Voltar à administração": back to the admin's own account, on /admin. */
export default function ReturnToAdminButton() {
  const [busy, setBusy] = useState(false);
  const goBack = async () => {
    setBusy(true);
    await fetch("/api/admin/return", { method: "POST" }).catch(() => null);
    // Whatever happened (an expired acting session ends in a login), /admin sorts it out.
    window.location.assign("/admin");
  };
  return (
    <button type="button" onClick={goBack} disabled={busy}
      style={{ background: "#1a1a1a", color: "white", border: "none", borderRadius: "999px", padding: "0.3rem 0.85rem", fontWeight: 700, fontSize: "0.82rem", cursor: "pointer" }}>
      {busy ? "A voltar…" : "Voltar à administração"}
    </button>
  );
}
