import { Phone } from "lucide-react";

/** The owner's phone number: what they log in with, and how a reset finds them. */
export default function PhoneField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div className="field">
      <label className="label">Telemóvel</label>
      <div className="input-wrap">
        <Phone className="input-icon" size={17} />
        <input
          type="tel"
          required
          placeholder="84 000 0000"
          className="input"
          value={value}
          onChange={e => onChange(e.target.value)}
        />
      </div>
    </div>
  );
}
