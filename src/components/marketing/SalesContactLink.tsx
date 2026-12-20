"use client";
import type { CSSProperties, ReactNode } from "react";
import { trackSalesContact, type SalesContactPlacement } from "@/lib/posthog-client";

/**
 * An external link to our sales WhatsApp/email that records the click
 * (`sales_contact_clicked`) — a client island so MarketingLanding itself
 * can stay a server component.
 */
export default function SalesContactLink({ href, placement, className, style, tabIndex, children }: {
  href: string;
  placement: SalesContactPlacement;
  className?: string;
  style?: CSSProperties;
  tabIndex?: number;
  children: ReactNode;
}) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className} style={style} tabIndex={tabIndex} onClick={() => trackSalesContact(placement)}>
      {children}
    </a>
  );
}
