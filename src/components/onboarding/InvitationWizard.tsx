"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Heart, Loader2 } from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import SavedTheme from "@/components/ui/SavedTheme";
import { createInvitation } from "@/lib/invitations";
import { keepDraft, newInvitation, parsedAge, readDraft, type InvitationDetails } from "@/lib/new-invitation";
import { keepReady, readReady, SAVE_READY_PATH } from "@/lib/ready-invitation";
import { startingTemplates } from "@/lib/onboarding-templates";
import { trackOnboarding } from "@/lib/posthog-client";
import { authPath } from "@/lib/safe-next-path";
import { getTemplate } from "@/lib/templates";
import AnswersScene from "./AnswersScene";
import DetailsStep, { detailProblems } from "./DetailsStep";
import LookStep from "./LookStep";

/** Step 2's address: the browser's back goes from it to step 1, not out of the page. */
const LOOK = "modelo";
const lookInAddress = () => new URLSearchParams(window.location.search).get("passo") === LOOK;

const startedFrom = () => {
  const query = new URLSearchParams(window.location.search);
  query.delete("passo");
  return query.toString();
};

const suggestedFor = (d: InvitationDetails, requested: string | null) => startingTemplates(
  d.type === "wedding" ? { type: "wedding" } : { type: "birthday", age: parsedAge(d.honoreeAge), pronoun: d.honoreePronoun },
  requested,
);

/**
 * Creating an invitation, in two short steps: who and when, then the look.
 * Only what the invitation can't do without is asked; photos, music, the
 * place, the programme and the families come after, on the finished
 * invitation (InvitationReady on its dashboard, then Settings). Used by two
 * hosts with different gating: the one-time `/onboarding` (only with zero
 * invitations) and `/dashboard/new` (any time). Who may see it is their job.
 * `?tipo=aniversario`, `?template=` (either type's), `?bride=`, `?groom=` and
 * `?date=` start it filled in.
 *
 * `visitor`: on the shared app, before having an account (/criar-convite).
 * Nothing is saved then: the invitation is kept in their browser (keepReady())
 * and the third step is the account, which comes back to `/dashboard/new?guardar=1`
 * to save it, with nothing more to tap.
 * `resume`: with an account that has no invitations yet, one still kept in the
 * browser is what's there to create, on the last step.
 * `plan`: the paid plan chosen on the landing page, named so the choice shows it was kept.
 */
export default function InvitationWizard({ visitor = false, resume = false, plan = null }: { visitor?: boolean; resume?: boolean; plan?: string | null }) {
  const router = useRouter();
  const params = useSearchParams();
  const { error } = useToast();
  const [requested] = useState(() => params.get("template"));
  const [details, setDetails] = useState<InvitationDetails>(() => ({
    type: params.get("tipo") === "aniversario" || (requested && getTemplate(requested).id === requested && getTemplate(requested).forType === "birthday") ? "birthday" : "wedding",
    brideName: params.get("bride") || "",
    groomName: params.get("groom") || "",
    honoreeName: "",
    honoreePronoun: null,
    honoreeAge: "",
    eventDate: params.get("date") || "",
  }));
  const [look, setLook] = useState(false);
  // Back on step 1 from step 2, not just arrived.
  const [returned, setReturned] = useState(false);
  // The template they tapped, if any; otherwise the first one suggested.
  const [picked, setPicked] = useState<string | null>(null);
  const [allSeen, setAllSeen] = useState(false);
  const [creating, setCreating] = useState(false);
  // Made before the account, and now saved into it.
  const [kept] = useState(() => {
    const ready = !visitor && params.get("guardar") === "1" ? readReady() : null;
    return ready && detailProblems(ready.details).length === 0 ? ready : null;
  });
  const [saving, setSaving] = useState(!!kept);
  const saveStarted = useRef(false);
  // Whether the page before this one in the browser's history is the details step.
  const cameFromDetails = useRef(false);

  // After a reload: what they had typed, on the step they were on.
  useEffect(() => {
    const draft = readDraft(startedFrom());
    if (draft) {
      /* eslint-disable react-hooks/set-state-in-effect -- only the browser knows it, after mounting */
      setDetails(draft.details);
      setPicked(draft.picked);
      setLook(lookInAddress() && detailProblems(draft.details).length === 0);
      /* eslint-enable react-hooks/set-state-in-effect */
    } else if (visitor || resume || (params.get("guardar") === "1" && !kept)) {
      // Back from the sign-up page, or on another day (one to save whose date
      // has passed since is there to correct). A template they've
      // since asked for wins over the one they had chosen.
      const ready = readReady();
      const query = new URLSearchParams(startedFrom());
      const same = ready?.from === startedFrom() || !(query.has("template") || query.has("tipo"));
      if (ready && (same || ready.details.type === details.type)) {
        setDetails(ready.details);
        setPicked(same ? ready.templateId : null);
        setLook((resume || lookInAddress()) && detailProblems(ready.details).length === 0);
      }
    }
    return () => keepDraft(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on arriving
  }, []);
  useEffect(() => keepDraft({ from: startedFrom(), details, picked }), [details, picked]);

  useEffect(() => {
    const onPop = () => {
      const onLook = lookInAddress();
      if (!onLook) {
        cameFromDetails.current = false;
        setReturned(true);
      }
      setLook(onLook);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const { first, rest } = suggestedFor(details, requested);
  const chosen = [...first, ...rest].find((t) => t.id === picked)?.id ?? first[0].id;

  const change = (changes: Partial<InvitationDetails>) => {
    const next = { ...details, ...changes };
    // Now a child's birthday, or no longer one: start on what suits it, not on the one tapped before.
    if (suggestedFor(next, requested).first[0].id !== first[0].id) setPicked(null);
    setDetails(next);
  };

  const goToLook = () => {
    trackOnboarding("details_done", { type: details.type, visitor });
    const query = new URLSearchParams(window.location.search);
    query.set("passo", LOOK);
    window.history.pushState(null, "", `${window.location.pathname}?${query}`);
    cameFromDetails.current = true;
    setLook(true);
  };

  const goBack = () => {
    setLook(false);
    setReturned(true);
    if (!lookInAddress()) return;
    if (cameFromDetails.current) {
      window.history.back();
      return;
    }
    // Back from the sign-up page, or after a reload: the browser's own "back" could leave for another page.
    const query = new URLSearchParams(window.location.search);
    query.delete("passo");
    const others = query.toString();
    window.history.replaceState(null, "", window.location.pathname + (others && `?${others}`));
  };

  const create = async () => {
    // Going forward again after a reload lands here with nothing filled in.
    if (detailProblems(details).length) return goBack();
    if (visitor) {
      keepReady({ from: startedFrom(), details, templateId: chosen });
      trackOnboarding("invitation_made", { type: details.type, templateId: chosen, allTemplates: allSeen });
      const plan = params.get("plano");
      router.push(`${authPath("/criar-conta", SAVE_READY_PATH)}${plan ? `&plano=${encodeURIComponent(plan)}` : ""}`);
      return;
    }
    setCreating(true);
    try {
      const inv = await createInvitation(newInvitation(details, chosen));
      if (!inv) throw new Error("Não foi possível criar o convite. Tente de novo.");
      // Another one, made while one waits to be saved, leaves that one alone.
      if (resume || kept) keepReady(null);
      trackOnboarding("invitation_created", { type: details.type, templateId: chosen, allTemplates: allSeen });
      router.push(`/dashboard/${inv.id}?created=true`);
    } catch (err) {
      error(err instanceof Error ? err.message : "Não foi possível criar o convite. Tente de novo.");
      setCreating(false);
    }
  };

  useEffect(() => {
    if (!kept || saveStarted.current) return;
    saveStarted.current = true;
    keepReady(null); // before asking: a reload meanwhile mustn't create it twice
    createInvitation(newInvitation(kept.details, kept.templateId)).catch(() => null).then((inv) => {
      if (inv) {
        trackOnboarding("invitation_created", { type: kept.details.type, templateId: kept.templateId });
        router.replace(`/dashboard/${inv.id}?created=true`);
        return;
      }
      // Still here, whole, to try again with "Criar convite".
      keepReady(kept);
      setDetails(kept.details);
      setPicked(kept.templateId);
      setLook(true);
      setSaving(false);
      error("Não foi possível guardar o convite. Tente de novo.");
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on arriving
  }, []);

  if (saving) {
    return (
      <main className="onb-page onb-saving" role="status">
        <SavedTheme />
        <Loader2 className="spin" size={32} style={{ color: "hsl(var(--p))" }} />
        <p>A guardar o seu convite…</p>
      </main>
    );
  }

  return (
    <main className="onb-page">
      {/* The landing page's look: whoever just signed up comes from it. */}
      <span className="mkt-root" hidden />
      <SavedTheme />
      <header className="onb-head">
        <Link href={visitor ? "/" : "/dashboard"} className="brand" aria-label={visitor ? "Vitana.rsvp, início" : "Vitana.rsvp, os meus convites"}>
          <span className="brand-icon"><Heart fill="white" color="white" size={18} /></span>
          <span className="onb-brand-name">Vitana.rsvp</span>
        </Link>
        <span className="onb-step">Passo {look ? 2 : 1} de {visitor ? 3 : 2}</span>
      </header>
      {plan && <p className="onb-plan">Plano <strong>{plan}</strong>. Crie primeiro o convite, sem pagar nada.</p>}
      <div className="onb-card">
        {look ? (
          <LookStep details={details} first={first} rest={rest} chosen={chosen} creating={creating} visitor={visitor} onChoose={setPicked} onShowAll={() => setAllSeen(true)} onBack={goBack} onCreate={create} />
        ) : (
          <DetailsStep visitor={visitor} details={details} returned={returned} onChange={change} onNext={goToLook} />
        )}
      </div>
      {!look && (visitor || resume) && <AnswersScene />}
    </main>
  );
}
