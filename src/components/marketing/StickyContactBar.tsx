"use client";
import { useEffect, useState, type ReactNode } from "react";
import SalesContactLink from "@/components/marketing/SalesContactLink";

/**
 * The landing page's main action pinned to the bottom of a phone's screen
 * (hidden from 769px up by globals.css), for when neither of the page's own
 * action rows is on screen: WhatsApp is the whole funnel, so it should never
 * be more than a thumb away. Rendered hidden on the server and shown once the
 * page has measured, so nothing jumps while it loads.
 */
export default function StickyContactBar({ href, children }: { href: string; children: ReactNode }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const targets = [...document.querySelectorAll(".landing-cta-row")];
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
      <SalesContactLink href={href} placement="sticky" className="btn btn-primary" style={{ width: "100%", color: "white" }} tabIndex={visible ? undefined : -1}>
        {children}
      </SalesContactLink>
    </div>
  );
}
