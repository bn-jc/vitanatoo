"use client";
import type { CSSProperties, ReactNode } from "react";
import { trackSalesContact, type SalesContactPlacement } from "@/lib/posthog-client";

/**
 * An external link to our sales WhatsApp/email that records the click
 * (`sales_contact_clicked`) — a client island so MarketingLanding itself
 * can stay a server component.
 *
 * Same tab, not a new one: visitors often arrive from an invitation, still
 * inside WhatsApp's in-app browser, where a target="_blank" link often does
 * nothing. A wa.me/mailto: link hands over to the app either way.
 */
export default function SalesContactLink({ href, placement, className, style, children }: {
  href: string;
  placement: SalesContactPlacement;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <a href={href} rel="noreferrer" className={className} style={style} onClick={() => trackSalesContact(placement)}>
      {children}
    </a>
  );
}
