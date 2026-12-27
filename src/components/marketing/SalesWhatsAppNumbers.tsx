import { Fragment, type CSSProperties } from "react";
import SalesContactLink from "@/components/marketing/SalesContactLink";
import type { SalesWhatsAppNumber } from "@/lib/instance-mode";
import type { SalesContactPlacement } from "@/lib/posthog-client";

/** Our WhatsApp numbers written out, each opening its own chat: "+258 … ou +258 …". */
export default function SalesWhatsAppNumbers({ numbers, placement, style }: {
  numbers: SalesWhatsAppNumber[];
  placement: SalesContactPlacement;
  style?: CSSProperties;
}) {
  return (
    <>
      {numbers.map((n, i) => (
        <Fragment key={n.href}>
          {i > 0 && " ou "}
          <SalesContactLink href={n.href} placement={placement} style={{ whiteSpace: "nowrap", ...style }}>{n.label}</SalesContactLink>
        </Fragment>
      ))}
    </>
  );
}
