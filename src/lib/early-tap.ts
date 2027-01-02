/**
 * On a slow phone the cover shows seconds before the code that opens it has
 * loaded, and a tap in between used to do nothing. A few lines sent with the
 * page (EARLY_TAP_SCRIPT, drawn by <EarlyTap />) keep that tap and say "A
 * abrir…" (invite.css, html[data-opening]); useSplashOpening then opens the
 * cover as soon as it can.
 */

type EarlyTapWindow = Window & { __inviteTap?: { tapped: boolean; stop: () => void } };

/** What opens a cover: its button, or anything marked data-opens-invite. */
export const OPENS_INVITE = ".splash-open-btn, [data-opens-invite]";

export const EARLY_TAP_SCRIPT = `(function(){var d=document,s={tapped:false,stop:function(){d.removeEventListener("click",f,true);d.documentElement.removeAttribute("data-opening")}};function f(e){var t=e.target;if(t&&t.closest&&t.closest(${JSON.stringify(OPENS_INVITE)})){s.tapped=true;d.documentElement.setAttribute("data-opening","")}}d.addEventListener("click",f,true);window.__inviteTap=s})()`;

/** Whether the guest tapped the cover before this code could answer. From here on it does, so the script stops listening. */
export function openedEarly(): boolean {
  const kept = (window as EarlyTapWindow).__inviteTap;
  if (!kept) return false;
  const { tapped } = kept;
  stopWatchingEarlyTaps();
  return tapped;
}

export function stopWatchingEarlyTaps() {
  const w = window as EarlyTapWindow;
  w.__inviteTap?.stop();
  delete w.__inviteTap;
}
