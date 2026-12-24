"use client";
import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { welcomeMessage } from "@/lib/admin-customers";
import { problemStyle, rowButton } from "./admin-styles";

/** Copies the message that hands an account to its customer. */
export default function CopyWelcomeButton({ customer, siteUrl }: { customer: Parameters<typeof welcomeMessage>[0]; siteUrl: string }) {
  const text = welcomeMessage(customer, siteUrl);
  // Which text was copied: once a number changes, it's a new message to copy.
  const [copied, setCopied] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  };

  return (
    <>
      <button type="button" className="btn btn-ghost btn-sm" style={rowButton} onClick={copy}>
        {copied === text ? <Check size={15} /> : <Copy size={15} />}
        <span aria-live="polite">{copied === text ? "Mensagem copiada" : "Copiar mensagem de entrega"}</span>
      </button>
      {failed && <p role="alert" style={problemStyle}>O navegador não deixou copiar. Tente de novo.</p>}
    </>
  );
}
