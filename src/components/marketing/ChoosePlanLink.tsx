"use client";
import type { ReactNode } from "react";
import Link from "next/link";
import { saveChosenPlan, signupWithPlanPath } from "@/lib/chosen-plan";

/** A price card's button: on to signing up, remembering the plan for someone
 * who already has an account too (they go straight to the dashboard). */
export default function ChoosePlanLink({ plan, className, children }: { plan: string | null; className: string; children: ReactNode }) {
  return (
    <Link href={plan ? signupWithPlanPath(plan) : "/criar-conta"} className={className} style={{ width: "100%" }} onClick={() => saveChosenPlan(plan)}>
      {children}
    </Link>
  );
}
