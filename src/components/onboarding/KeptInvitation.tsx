"use client";
import { useEffect, useState } from "react";
import { formatDate } from "@/lib/date-utils";
import { showInPreview } from "@/lib/new-invitation";
import { readReady, readyName, type ReadyInvitation } from "@/lib/ready-invitation";
import { getTemplate } from "@/lib/templates";

/** On the account step: the invitation they've just made, with their own names, which the account will keep. */
export default function KeptInvitation({ plan }: { /** What it costs, in one line. */ plan?: string }) {
  const [kept, setKept] = useState<ReadyInvitation | null>(null);
  useEffect(() => {
    const ready = readReady();
    // The picture reads what this tab stores, and this may be another tab.
    if (ready) showInPreview(ready.details, ready.templateId);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only the browser knows it, after mounting
    setKept(ready);
  }, []);
  if (!kept) return null;
  const template = getTemplate(kept.templateId);
  return (
    <div className="onb-kept">
      <div className="onb-kept-phone" aria-hidden="true" style={{ background: template.colors.bg }}>
        <iframe src="/onboarding/preview" title="" tabIndex={-1} />
      </div>
      <p>
        <strong>{readyName(kept)}</strong>
        <span>{formatDate(kept.details.eventDate)}</span>
        <span className="onb-kept-model">Modelo {template.name}</span>
        {plan && <span className="onb-kept-plan">{plan}</span>}
      </p>
    </div>
  );
}
