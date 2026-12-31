import { EARLY_TAP_SCRIPT } from "@/lib/early-tap";

/** Keeps a tap on the cover made before the invitation's code has loaded (src/lib/early-tap.ts). A server component: the script runs as the page arrives. */
export default function EarlyTap() {
  return <script dangerouslySetInnerHTML={{ __html: EARLY_TAP_SCRIPT }} />;
}
