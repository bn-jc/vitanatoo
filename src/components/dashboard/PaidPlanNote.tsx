"use client";
import Link from "next/link";
import { planNoticeHref } from "./overview/PlanNotice";

/** Beside something the free plan doesn't have: says so, and leads to the plans (src/lib/plans.ts). */
export default function PaidPlanNote({ invitationId, children }: { invitationId: string; children: React.ReactNode }) {
  return (
    <p role="note" style={{ margin: 0, padding: "0.85rem 1.1rem", borderRadius: "1rem", border: "1px solid hsl(var(--p) / 0.3)", background: "hsl(var(--p) / 0.06)", fontSize: "0.85rem", lineHeight: 1.5, textWrap: "pretty" }}>
      {children}{" "}
      <Link href={planNoticeHref(invitationId)} style={{ color: "hsl(var(--p))", fontWeight: 700, textDecoration: "underline", textUnderlineOffset: "3px" }}>Ver os planos</Link>
    </p>
  );
}
