"use client";
import type { ReactNode } from "react";
import SalesContactLink from "@/components/marketing/SalesContactLink";
import { useInstance } from "@/lib/InstanceContext";
import { buildSalesContactUrl } from "@/lib/instance-mode";
import { maybeForeignPhone } from "@/lib/signup-problems";

export const PHONE_PROBLEM_ID = "auth-phone-problem";

/** Under PhoneField: what's wrong with the number, and our WhatsApp when it may be from another country. */
export default function PhoneProblem({ problem, phone, placement, children }: { problem: string; phone: string; placement: "signup" | "login"; children?: ReactNode }) {
  const doing = placement === "signup" ? "criar conta" : "entrar";
  const href = buildSalesContactUrl(useInstance().sales, `Olá! Quero ${doing} no Vitana.rsvp, mas o meu número não é de Moçambique.`);
  return (
    <div id={PHONE_PROBLEM_ID} role="alert" style={{ color: "hsl(var(--error))", fontSize: "0.875rem", marginTop: "0.35rem", fontWeight: 500 }}>
      {problem}{" "}
      {children}
      {href && maybeForeignPhone(phone) && <>O seu é de outro país? <SalesContactLink href={href} placement={placement} style={{ color: "hsl(var(--p))", fontWeight: 700 }}>Fale connosco</SalesContactLink></>}
    </div>
  );
}
