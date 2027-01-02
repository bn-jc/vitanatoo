"use client";
import { useEffect, useRef, useState } from "react";
import { Loader2, RotateCcw } from "lucide-react";

/** "Reenviar código", disabled with a countdown until the code can be sent again. */
export default function ResendButton({
  onResend,
  initialWait = 60,
}: {
  onResend: () => Promise<number | null>;
  initialWait?: number;
}) {
  const [secondsLeft, setSecondsLeft] = useState(initialWait);
  const [loading, setLoading] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    timerRef.current = setInterval(() => setSecondsLeft(s => Math.max(0, s - 1)), 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [secondsLeft]);

  const handleResend = async () => {
    setLoading(true);
    const wait = await onResend();
    setLoading(false);
    setSecondsLeft(wait ?? 60);
  };

  const canResend = secondsLeft <= 0 && !loading;

  return (
    <button
      type="button"
      onClick={handleResend}
      disabled={!canResend}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "0.4rem",
        fontSize: "0.875rem",
        fontWeight: 600,
        color: canResend ? "hsl(var(--p))" : "hsl(var(--fg2))",
        background: "none",
        border: "none",
        cursor: canResend ? "pointer" : "not-allowed",
        minHeight: 44,
        padding: "0.25rem 0",
        transition: "color 0.2s",
      }}
    >
      {loading
        ? <Loader2 size={14} className="spin" />
        : <RotateCcw size={14} />}
      {secondsLeft > 0 ? `Reenviar em ${secondsLeft}s` : "Reenviar código"}
    </button>
  );
}
