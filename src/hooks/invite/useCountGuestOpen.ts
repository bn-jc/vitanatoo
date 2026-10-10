import { useEffect } from "react";

/**
 * Tells the server a guest opened their invitation (Guest.openedCount and
 * lastOpenedAt), once per browser tab session: reloading or scrolling back
 * doesn't count again, coming back another day does. Counted here in the
 * browser, not when the server renders the page, so apps fetching the link to
 * draw its preview (WhatsApp & co.) never count. Not for the owner or the
 * preview link (no guest).
 */
export function useCountGuestOpen(guestId: string | undefined, isOwner: boolean) {
  useEffect(() => {
    if (!guestId || isOwner) return;
    const key = `vitana.opened.${guestId}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // Storage blocked (private mode): count this load, the server still
      // skips bots and the owner.
    }
    fetch(`/api/guests/${encodeURIComponent(guestId)}/opened`, { method: "POST", keepalive: true }).catch(() => {});
  }, [guestId, isOwner]);
}
