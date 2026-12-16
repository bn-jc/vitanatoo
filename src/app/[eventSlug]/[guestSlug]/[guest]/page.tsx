import type { Metadata } from "next";
import { InvitePage, inviteMetadata } from "../../invite-page";

/**
 * `/{customer}/{event}/{guest}`: a guest's invitation on the shared app
 * (INSTANCE_MODE=platform). The folder names are the two-level route's,
 * which Next requires at the same level: here [eventSlug] is the customer's
 * handle and [guestSlug] the event. See ../../invite-page.tsx.
 */
interface Props {
  params: Promise<{ eventSlug: string; guestSlug: string; guest: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { eventSlug: customer, guestSlug: eventSlug, guest } = await params;
  return inviteMetadata({ customer, eventSlug, guestSlug: guest });
}

export default async function Page({ params }: Props) {
  const { eventSlug: customer, guestSlug: eventSlug, guest } = await params;
  return <InvitePage inviteRef={{ customer, eventSlug, guestSlug: guest }} />;
}
