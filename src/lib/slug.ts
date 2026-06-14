export function generateSlugPath(invitationId: string, guestId: string): string {
  return `/invite/${invitationId}?g=${guestId}`;
}
