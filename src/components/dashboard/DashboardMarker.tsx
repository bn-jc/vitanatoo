/**
 * Marks a page as the owner's dashboard, so globals.css can scope owner-only
 * styles with `html:has(.dash-root)`: the darker accent for readable text,
 * focus rings, bigger checkboxes. It reaches dialogs portalled to <body> too,
 * but never the guest invitation, nor its preview (an <iframe>, so another
 * document).
 */
export default function DashboardMarker() {
  return <span className="dash-root" hidden />;
}
