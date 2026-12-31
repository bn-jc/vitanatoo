"use client";
import { useEffect, useRef, useState } from "react";
import type { Invitation } from "@/lib/invitations";
import { revealsCoverPhoto } from "@/lib/cover-focus";
import { openedEarly, stopWatchingEarlyTaps } from "@/lib/early-tap";

export type EnvelopeState = 'closed' | 'opening' | 'open' | 'slid-out';

/** Covers that just fade away; every other style opens as an envelope. */
const FADING_COVERS = new Set(['clean', 'hero', 'gatefold', 'regal']);

/** Covers that answer the tap with a gesture of their own before they fade, and how long it takes. */
const GESTURE_MS: Record<string, number> = { knot: 1500, candle: 1300, slash: 1000, penalty: 1600, bow: 1500, binoculars: 1200, wrap: 1700, record: 2000 };

/** The cover's own fade (.fade-out, the doors). */
const FADE_MS = 800;
/** The envelope's flap. */
const FLAP_MS = 700;
/** Fully risen out of the envelope and unobscured, long enough to read the
 * couple's names and date before the card slides away. */
const HOLD_MS = 2800;

const seenKey = (id: string) => `vitana.aberto.${id}`;
// A browser may refuse storage (private windows): then it's always the first time.
const wasSeen = (id: string) => { try { return !!localStorage.getItem(seenKey(id)); } catch { return false; } };
const markSeen = (id: string) => { try { localStorage.setItem(seenKey(id), "1"); } catch { /* the first time again */ } };

/**
 * The cover's opening sequence: the envelope's steps (or the fade for the
 * covers without one), then the cover photo's moment (CoverPhotoReveal,
 * Invitation.splashReveal) when the couple turned it on. Page scroll stays
 * locked until the invitation itself shows.
 *
 * `remember`: a guest coming back (for the address, the hour) has seen it all:
 * from the second time in this browser the cover just fades, under a second.
 * Not for the owner or a demo, who came to see the opening.
 */
export function useSplashOpening(inv: Invitation, remember = false) {
  const [openedByGuest, setOpenedByGuest] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [revealing, setRevealing] = useState(false);
  const [envelopeState, setEnvelopeState] = useState<EnvelopeState>('closed');
  // Where the sequence is, apart from what's drawn: a tap can arrive twice
  // before React draws the first (one kept from before it started, a double tap).
  const step = useRef<EnvelopeState>('closed');
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const after = (ms: number, next: () => void) => { timer.current = window.setTimeout(next, ms); };

  /** The cover goes: then the invitation, with the cover photo's moment on
   * top of it first when the couple turned that on. */
  const leave = (withPhoto: boolean) => {
    step.current = 'slid-out';
    setIsClosing(true);
    after(FADE_MS, () => {
      setOpenedByGuest(true);
      if (withPhoto && revealsCoverPhoto(inv)) setRevealing(true);
    });
  };

  const slideOut = () => {
    window.clearTimeout(timer.current);
    setEnvelopeState('slid-out');
    leave(true);
  };

  const openInvite = () => {
    // A tap while the card is held out: the guest has read it.
    if (step.current === 'open') return slideOut();
    if (step.current !== 'closed') return;

    const seen = remember && wasSeen(inv.id);
    if (remember) markSeen(inv.id);
    if (seen) return leave(false);
    if (inv.splashStyle && FADING_COVERS.has(inv.splashStyle)) return leave(true);

    const gesture = GESTURE_MS[inv.splashStyle ?? ""];
    if (gesture) {
      step.current = 'opening';
      setEnvelopeState('opening');
      return after(gesture, () => leave(true));
    }

    step.current = 'opening';
    setEnvelopeState('opening');
    after(FLAP_MS, () => {
      step.current = 'open';
      setEnvelopeState('open');
      after(HOLD_MS, slideOut);
    });
  };

  // With the splash turned off there's nothing to open: the invitation
  // starts open.
  const isOpened = openedByGuest || inv.showSplash === false;

  // A tap from before this code had loaded (a slow phone) opens it now.
  const openRef = useRef(openInvite);
  useEffect(() => { openRef.current = openInvite; });
  useEffect(() => {
    if (openedEarly()) openRef.current();
    return stopWatchingEarlyTaps;
  }, []);
  useEffect(() => { if (isOpened) stopWatchingEarlyTaps(); }, [isOpened]);

  // Lock scroll while the splash (or the cover photo's moment) is visible
  useEffect(() => {
    if (!isOpened || revealing) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isOpened, revealing]);

  return {
    isOpened,
    isClosing,
    envelopeState,
    revealing,
    openInvite,
    endReveal: () => setRevealing(false),
  };
}
