import type { CSSProperties, ReactNode } from "react";
import { Loader2 } from "lucide-react";

/** A form's main button, showing a spinner instead of its label while it works. */
export default function AuthSubmitButton({
  loading,
  disabled,
  style,
  children,
}: {
  loading: boolean;
  /** Disabled for another reason too (it always is while loading). */
  disabled?: boolean;
  style?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <button
      type="submit"
      className="btn btn-primary"
      style={{ fontSize: "1rem", color: "white", ...style }}
      disabled={loading || disabled}
    >
      {loading ? <Loader2 size={20} className="spin" /> : children}
    </button>
  );
}
