import { radioKeys, radioTabIndex } from "@/lib/radio-keys";

/** Two answers side by side, one of them chosen. Quieter than a button that does something. */
export default function ChoicePair<T extends string>({ label, labelledBy, value, options, disabled, problemId, onChange, firstRef }: {
  label?: string;
  labelledBy?: string;
  value: T | null;
  options: readonly (readonly [T, string])[];
  disabled?: boolean;
  /** The message saying what's wrong with the answer, while there is one. */
  problemId?: string;
  onChange: (value: T) => void;
  firstRef?: React.Ref<HTMLButtonElement>;
}) {
  return (
    <div role="radiogroup" aria-label={label} aria-labelledby={labelledBy} aria-invalid={!!problemId} aria-describedby={problemId} onKeyDown={radioKeys} className="onb-pair">
      {options.map(([id, text], i) => (
        <button key={id} ref={i === 0 ? firstRef : undefined} type="button" role="radio" aria-checked={value === id} tabIndex={radioTabIndex(value === id, i === 0, value !== null)} disabled={disabled} className="onb-choice" onClick={() => onChange(id)}>
          {text}
        </button>
      ))}
    </div>
  );
}
