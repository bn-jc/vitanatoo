"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { keepReady, readReady, readyName, SAVE_READY_PATH } from "@/lib/ready-invitation";

/** On the dashboard: an invitation made in this browser before logging in, still to be saved in the account. */
export default function UnsavedInvitation() {
  const [name, setName] = useState<string | null>(null);
  useEffect(() => {
    const ready = readReady();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only the browser knows it, after mounting
    if (ready) setName(readyName(ready));
  }, []);
  if (!name) return null;
  return (
    <section className="dh-unsaved" aria-label="Convite por guardar">
      <p>Tem um convite por guardar: <strong>{name}</strong></p>
      <div>
        <button type="button" className="btn btn-ghost" onClick={() => { keepReady(null); setName(null); }}>Não guardar</button>
        <Link href={SAVE_READY_PATH} className="btn btn-primary" style={{ color: "white" }}>Guardar</Link>
      </div>
    </section>
  );
}
