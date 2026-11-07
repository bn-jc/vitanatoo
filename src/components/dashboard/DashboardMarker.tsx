/**
 * Marks a page as the owner's side (the dashboard, onboarding and login), so
 * globals.css can scope owner-only styles with `html:has(.dash-root)`: the
 * darker accent for readable text, focus rings, the button system. It reaches
 * dialogs portalled to <body> too, but never the guest invitation, nor its
 * preview (an <iframe>, so another document).
 */
export default function DashboardMarker() {
  return <span className="dash-root" hidden />;
}
