"use client";
import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import SalesContactLink from "@/components/marketing/SalesContactLink";

/**
 * The landing page's main action pinned to the bottom of a phone's screen
 * (hidden from 769px up by globals.css), for when neither of the page's own
 * action rows is on screen: WhatsApp is the whole funnel, so it should never
 * be more than a thumb away. It also steps aside over the plans, whose own
 * buttons carry the plan being chosen. `internal`: a page of this site (the shared
 * app's "Criar o meu convite") instead of our WhatsApp/email. Rendered hidden on the server and shown once the
 * page has measured, so nothing jumps while it loads.
 */
export default function StickyContactBar({ href, internal = false, children }: { href: string; internal?: boolean; children: ReactNode }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const targets = [...document.querySelectorAll(".landing-cta-row, .pricing-layout")];
    if (!targets.length || typeof IntersectionObserver === "undefined") return;
    const onScreen = new Set<Element>();
    const observer = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) onScreen.add(e.target);
        else onScreen.delete(e.target);
      }
      setVisible(onScreen.size === 0);
    });
    targets.forEach((t) => observer.observe(t));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="sticky-contact-bar" data-visible={visible} aria-hidden={!visible}>
      {internal ? (
        <Link href={href} className="btn btn-primary" style={{ width: "100%", color: "white" }} tabIndex={visible ? undefined : -1}>
          {children}
        </Link>
      ) : (
        <SalesContactLink href={href} placement="sticky" className="btn btn-primary" style={{ width: "100%", color: "white" }} tabIndex={visible ? undefined : -1}>
          {children}
        </SalesContactLink>
      )}
    </div>
  );
}
