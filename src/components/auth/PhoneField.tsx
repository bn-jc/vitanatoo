import { Phone } from "lucide-react";

/** The owner's phone number: what they log in with, and how a reset finds them. */
export default function PhoneField({ value, onChange, problemId }: { value: string; onChange: (value: string) => void; /** The id of the text saying what's wrong with it, when something is. */ problemId?: string }) {
  return (
    <div className="field">
      <label className="label" htmlFor="auth-phone">Telemóvel</label>
      <div className="input-wrap">
        <Phone className="input-icon" size={17} />
        <input
          id="auth-phone"
          type="tel"
          autoComplete="tel"
          required
          aria-invalid={problemId ? true : undefined}
          aria-describedby={problemId}
          placeholder="84 000 0000"
          className="input"
          value={value}
          onChange={e => onChange(e.target.value)}
        />
      </div>
    </div>
  );
}
