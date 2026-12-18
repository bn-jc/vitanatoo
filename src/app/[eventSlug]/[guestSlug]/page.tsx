import type { Metadata } from "next";
import { InvitePage, inviteMetadata } from "../invite-page";

/** `/{event}/{guest}`: a guest's invitation on a couple's own instance (see ../invite-page.tsx). */
interface Props {
  params: Promise<{ eventSlug: string; guestSlug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { eventSlug, guestSlug } = await params;
  return inviteMetadata({ customer: null, eventSlug, guestSlug });
}

export default async function Page({ params }: Props) {
  const { eventSlug, guestSlug } = await params;
  return <InvitePage inviteRef={{ customer: null, eventSlug, guestSlug }} />;
}
