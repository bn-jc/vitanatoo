import InviteNotFound from "@/components/instance/InviteNotFound";

// Guests who follow a broken invite link get an invite-specific 404 (no
// dashboard links) instead of the root not-found page.
export default function NotFound() {
  return <InviteNotFound />;
}
