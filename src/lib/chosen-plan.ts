/**
 * The plan someone tapped on the landing page ("Escolher Essencial"), kept in
 * their own browser until their event has a plan, so the dashboard's notice
 * (PlanNotice) and the receipt they send us can name it. Only a name to show:
 * the plan itself is given by us in /admin once it's paid.
 */
const KEY = "vitana.chosenPlan";
const KEEP_MS = 30 * 24 * 60 * 60 * 1000;

/** Null (they chose Grátis) forgets an earlier choice. */
export function saveChosenPlan(name: string | null) {
  try {
    if (name) localStorage.setItem(KEY, JSON.stringify({ name, savedAt: Date.now() }));
    else localStorage.removeItem(KEY);
  } catch {
    // Storage blocked: they tell us the plan themselves, as before.
  }
}

export function readChosenPlan(): string | null {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (!raw || typeof raw.name !== "string" || typeof raw.savedAt !== "number") return null;
    return Date.now() - raw.savedAt <= KEEP_MS ? raw.name : null;
  } catch {
    return null;
  }
}

/** Starting with a plan in mind; the sign-up page shows it only if it's one we sell. */
export function startWithPlanPath(name: string): string {
  return `/criar-convite?plano=${encodeURIComponent(name)}`;
}
