"use client";
import { useEffect, useState } from "react";
import { formatDate } from "@/lib/date-utils";
import { readReady, type ReadyInvitation } from "@/lib/new-invitation";
import { templateThumb } from "@/lib/onboarding-templates";
import { getTemplate } from "@/lib/templates";

/** On the sign-up page: the invitation they've just made, which the account will keep. */
export default function KeptInvitation() {
  const [kept, setKept] = useState<ReadyInvitation | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- only the browser knows it, after mounting
  useEffect(() => setKept(readReady()), []);
  if (!kept) return null;
  const { details: d } = kept;
  const template = getTemplate(kept.templateId);
  return (
    <div className="onb-kept">
      <img src={templateThumb(template.id)} alt="" width={330} height={330} />
      <p>
        <strong>{d.type === "birthday" ? `Aniversário ${d.honoreePronoun === "ele" ? "do" : "da"} ${d.honoreeName.trim()}` : `${d.groomName.trim()} & ${d.brideName.trim()}`}</strong>
        <span>{formatDate(d.eventDate)}</span>
        <span>Modelo {template.name}</span>
      </p>
    </div>
  );
}
