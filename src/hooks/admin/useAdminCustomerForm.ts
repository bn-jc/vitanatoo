import { useEffect, useRef, useState, type FormEvent } from "react";
import type { SignupProblems } from "@/lib/signup";

type Field = "name" | "phone" | "email" | "handle";
interface Created { handle: string; phone: string; name: string | null }

async function postJson(url: string, body: unknown): Promise<{ ok: boolean; data: Record<string, unknown> }> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return { ok: res.ok, data: await res.json().catch(() => ({})) };
}

/**
 * /admin's "Criar cliente": the same live check of the address as sign-up
 * (free or taken, with suggestions from the name, following the name until
 * one is typed), then POST /api/admin/customers. The email is optional here.
 */
export function useAdminCustomerForm({ onCreated }: { onCreated: () => void }) {
  const empty = { name: "", phone: "", email: "", handle: "" };
  const [details, setDetails] = useState(empty);
  const [handleEdited, setHandleEdited] = useState(false);
  const [problems, setProblems] = useState<SignupProblems>({});
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [handleFree, setHandleFree] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<Created | null>(null);
  const [copied, setCopied] = useState(false);
  const seq = useRef(0);

  const set = (field: Field, value: string) => {
    if (field === "handle") {
      setHandleEdited(true);
      value = value.toLowerCase().replace(/[^a-z0-9-]/g, "");
    }
    setDetails((d) => ({ ...d, [field]: value }));
    setProblems((p) => ({ ...p, [field]: undefined }));
  };

  useEffect(() => {
    const mine = ++seq.current;
    const timer = setTimeout(async () => {
      if (!details.name && !details.handle) return;
      const { ok, data } = await postJson("/api/auth/signup/check", { name: details.name, handle: details.handle }).catch(() => ({ ok: false, data: {} as Record<string, unknown> }));
      if (!ok || mine !== seq.current) return;
      const offered = (data.suggestions as string[]) ?? [];
      setSuggestions(offered);
      if (!handleEdited && offered[0] && (!details.handle || data.handle)) {
        setDetails((d) => ({ ...d, handle: offered[0] }));
        return;
      }
      setHandleFree(!!details.handle && !data.handle);
      setProblems((p) => ({ ...p, handle: details.handle && data.handle ? String(data.handle) : p.handle }));
    }, 400);
    return () => clearTimeout(timer);
  }, [details.name, details.handle, handleEdited]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { ok, data } = await postJson("/api/admin/customers", details);
      if (ok) {
        setCreated(data.customer as Created);
        setCopied(false);
        setDetails(empty);
        setHandleEdited(false);
        setHandleFree(false);
        setSuggestions([]);
        onCreated();
      } else {
        const message = String(data.error ?? "Não foi possível criar a conta.");
        // The route answers with one message; put it on the field it's about.
        if (/link|endereço|reservado|letras/i.test(message)) setProblems((p) => ({ ...p, handle: message }));
        else if (/número|telem/i.test(message)) setProblems((p) => ({ ...p, phone: message }));
        else setError(message);
      }
    } catch {
      setError("Ocorreu um erro de rede.");
    }
    setLoading(false);
  };

  const pickHandle = (handle: string) => {
    setHandleEdited(true);
    setDetails((d) => ({ ...d, handle }));
    setProblems((p) => ({ ...p, handle: undefined }));
  };

  /** A message to send the new customer: where to log in and where their invitations live. */
  const copyWelcome = async (siteUrl: string) => {
    if (!created) return;
    const text = `Olá${created.name ? ` ${created.name.split(" ")[0]}` : ""}! A sua conta no Vitana.rsvp está pronta.\n\nEntre em ${siteUrl}/login com o seu número; recebe um código por WhatsApp.\nOs seus convites ficam em ${siteUrl}/${created.handle}/…`;
    await navigator.clipboard?.writeText(text).catch(() => null);
    setCopied(true);
  };

  return { details, set, problems, suggestions, handleFree, pickHandle, loading, error, created, copied, submit, copyWelcome };
}
