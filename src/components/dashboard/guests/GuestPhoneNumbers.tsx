import { AlertTriangle } from "lucide-react";
import { displayPhone, guestPhones, unreachedPhones, type ContactedGuest } from "@/lib/guest-phones";

/** A guest's numbers, side by side or one under the other; one the last message didn't reach (while the other got it) is marked. */
export default function GuestPhoneNumbers({ guest, none }: { guest: ContactedGuest; none?: string }) {
  const phones = guestPhones(guest);
  if (phones.length === 0) return <>{none}</>;
  const unreached = unreachedPhones(guest);
  return (
    <span style={{ display: "inline-flex", flexWrap: "wrap", gap: "0.1rem 0.75rem" }}>
      {phones.map((phone) => {
        const failed = unreached.includes(phone);
        return (
          <span
            key={phone}
            title={failed ? "A última mensagem não chegou a este número" : undefined}
            style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem", whiteSpace: "nowrap", ...(failed ? { color: "hsl(var(--warn))", fontWeight: 600 } : {}) }}
          >
            {failed && <AlertTriangle size={12} role="img" aria-label="Não chegou a" style={{ flexShrink: 0 }} />}
            {displayPhone(phone)}
          </span>
        );
      })}
    </span>
  );
}
