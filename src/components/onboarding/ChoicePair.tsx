/** Two answers side by side (a third, longer one goes under them), one of them chosen. Quieter than a button that does something. */
export default function ChoicePair<T extends string>({ label, labelledBy, value, options, disabled, onChange, firstRef }: {
  label?: string;
  labelledBy?: string;
  value: T | null;
  options: readonly (readonly [T, string])[];
  disabled?: boolean;
  onChange: (value: T) => void;
  firstRef?: React.Ref<HTMLButtonElement>;
}) {
  return (
    <div role="radiogroup" aria-label={label} aria-labelledby={labelledBy} className="onb-pair">
      {options.map(([id, text], i) => (
        <button key={id} ref={i === 0 ? firstRef : undefined} type="button" role="radio" aria-checked={value === id} disabled={disabled} className="onb-choice" onClick={() => onChange(id)}>
          {text}
        </button>
      ))}
    </div>
  );
}
