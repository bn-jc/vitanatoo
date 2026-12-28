"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Heart } from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import { createInvitation, type Invitation } from "@/lib/invitations";
import { birthdayInvitationDefaults, birthdayRsvpDeadline } from "@/lib/invitation-types";
import { startingTemplates } from "@/lib/onboarding-templates";
import { trackOnboarding } from "@/lib/posthog-client";
import { templateStart } from "@/lib/template-setup";
import { getTemplate } from "@/lib/templates";
import DetailsStep, { detailProblems, parsedAge, type InvitationDetails } from "./DetailsStep";
import LookStep from "./LookStep";

/** Step 2's address: the browser's back goes from it to step 1, not out of the page. */
const LOOK = "modelo";
const lookInAddress = () => new URLSearchParams(window.location.search).get("passo") === LOOK;

/** What the new invitation is saved with: the answers, and the template's own defaults for all the rest. */
function newInvitation(d: InvitationDetails, templateId: string): Partial<Invitation> {
  const event = { eventDate: d.eventDate, status: "PUBLISHED" as const };
  if (d.type === "birthday") {
    return {
      ...birthdayInvitationDefaults({ honoreeName: d.honoreeName, honoreePronoun: d.honoreePronoun ?? "ela", honoreeAge: parsedAge(d.honoreeAge), hostsLine: "", honoreeRelation: null, templateId }),
      ...event,
      rsvpDeadlineDate: birthdayRsvpDeadline(d.eventDate),
    };
  }
  const brideName = d.brideName.trim(), groomName = d.groomName.trim();
  return {
    title: `${groomName} & ${brideName}`,
    brideName, groomName,
    ...templateStart(templateId),
    ...event,
    // No photos yet: the template's own look, never a stranger's wedding.
    brideImage: "", groomImage: "", splashImage: "", storyImage: "", galleryImages: [], showGallery: false, showVideo: false,
  };
}

/**
 * Creating an invitation, in two short steps: who and when, then the look.
 * Only what the invitation can't do without is asked; photos, music, the
 * place, the programme and the families come after, on the finished
 * invitation (InvitationReady on its dashboard, then Settings). Used by two
 * hosts with different gating: the one-time `/onboarding` (only with zero
 * invitations) and `/dashboard/new` (any time). Who may see it is their job.
 * `?tipo=aniversario`, `?template=` (either type's), `?bride=`, `?groom=` and
 * `?date=` start it filled in.
 */
export default function InvitationWizard() {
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
  // The template they tapped, if any; otherwise the first one suggested.
  const [picked, setPicked] = useState<string | null>(null);
  const [allSeen, setAllSeen] = useState(false);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const onPop = () => setLook(lookInAddress());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const { first, rest } = startingTemplates(
    details.type === "wedding" ? { type: "wedding" } : { type: "birthday", age: parsedAge(details.honoreeAge), pronoun: details.honoreePronoun },
    requested,
  );
  const chosen = [...first, ...rest].find((t) => t.id === picked)?.id ?? first[0].id;

  const goToLook = () => {
    trackOnboarding("details_done", { type: details.type });
    const query = new URLSearchParams(window.location.search);
    query.set("passo", LOOK);
    window.history.pushState(null, "", `${window.location.pathname}?${query}`);
    setLook(true);
  };

  const goBack = () => {
    setLook(false);
    if (lookInAddress()) window.history.back();
  };

  const create = async () => {
    // Going forward again after a reload lands here with nothing filled in.
    if (detailProblems(details).length) return goBack();
    setCreating(true);
    try {
      const inv = await createInvitation(newInvitation(details, chosen));
      if (!inv) throw new Error("Não foi possível criar o convite. Tente de novo.");
      trackOnboarding("invitation_created", { type: details.type, templateId: chosen, allTemplates: allSeen });
      router.push(`/dashboard/${inv.id}?created=true`);
    } catch (err) {
      error(err instanceof Error ? err.message : "Não foi possível criar o convite. Tente de novo.");
      setCreating(false);
    }
  };

  return (
    <main className="onb-page">
      {/* The landing page's look: whoever just signed up comes from it. */}
      <span className="mkt-root" hidden />
      <header className="onb-head">
        <Link href="/dashboard" className="brand" aria-label="Vitana.rsvp, os meus convites">
          <span className="brand-icon"><Heart fill="white" color="white" size={18} /></span>
          <span className="onb-brand-name">Vitana.rsvp</span>
        </Link>
        <span className="onb-step">Passo {look ? 2 : 1} de 2</span>
      </header>
      <div className="onb-card">
        {look ? (
          <LookStep first={first} rest={rest} chosen={chosen} creating={creating} onChoose={setPicked} onShowAll={() => setAllSeen(true)} onBack={goBack} onCreate={create} />
        ) : (
          <DetailsStep details={details} onChange={(change) => setDetails((d) => ({ ...d, ...change }))} onNext={goToLook} />
        )}
      </div>
    </main>
  );
}
