"use client";
import { useEffect, useState } from "react";
import { Check } from "lucide-react";

/** Sample answers, one after the other: who, how many come, and the running count. */
const ANSWERS = [
  { who: "Tia Graça", people: 4, total: 4 },
  { who: "Paulo", people: 1, total: 5 },
  { who: "Família Sitoe", people: 6, total: 11 },
];
const EVERY_MS = 1400;

/**
 * Under step 1, for whoever is making their first invitation: a problem every
 * host knows (nobody says how many are coming) and the invitation solving it.
 * The answers arrive once and stop; with reduced motion they're all there.
 * It's below the form, so it never pushes a field or the button down.
 */
export default function AnswersScene() {
  const [shown, setShown] = useState(1);
  useEffect(() => {
    if (shown >= ANSWERS.length) return;
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => setShown(still ? ANSWERS.length : shown + 1), still ? 0 : EVERY_MS);
    return () => window.clearTimeout(timer);
  }, [shown]);
  const { who, people, total } = ANSWERS[shown - 1];
  return (
    <section className="onb-scene" aria-labelledby="onb-scene-title">
      <div>
        <h2 id="onb-scene-title">Quantos vêm, afinal?</h2>
        <p>Cada convidado responde no próprio convite. A conta <span className="onb-whole">faz-se</span> sozinha.</p>
      </div>
      <div className="onb-scene-count" aria-hidden="true">
        <span key={total} className="onb-scene-total">{total}</span>
        <span className="onb-scene-unit">confirmados</span>
        <span key={who} className="onb-scene-answer"><Check size={14} strokeWidth={3} /> {who} +{people}</span>
      </div>
    </section>
  );
}
