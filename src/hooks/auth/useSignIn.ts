import { useState, type FormEvent } from "react";
import { authenticate } from "@/lib/users";

/** Logging in with phone + password. `onSignedIn` runs once the session is set. */
export function useSignIn({ phone, onSignedIn }: { phone: string; onSignedIn: () => void }) {
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await authenticate(phone, password);
      if (res.notFound) {
        setError("Número não registado.");
        setLoading(false);
        return;
      }
      if (res.error) {
        setError(res.error);
        setLoading(false);
        return;
      }
      if (res.user) {
        onSignedIn();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocorreu um erro de rede.");
    }
    setLoading(false);
  };

  return { password, setPassword, loading, error, submit };
}
