"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CONTINUE_READY_PATH, readReady, readyName } from "@/lib/ready-invitation";

/** Under the landing page's main button: they see their invitation before
 * having an account; or, once they've made one, the way back to it. */
export default function ContinueInvitation() {
  const [name, setName] = useState<string | null>(null);
  useEffect(() => {
    const ready = readReady();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only the browser knows it, after mounting
    if (ready) setName(readyName(ready));
  }, []);
  return (
    <p className="hero-try">
      {name ? <Link href={CONTINUE_READY_PATH}>Continuar: {name} <ArrowRight size={16} /></Link> : "Criem o vosso convite antes de pagar. Nem precisam de conta para o ver."}
    </p>
  );
}
