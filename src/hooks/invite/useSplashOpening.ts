"use client";
import { useEffect, useState } from "react";
import type { Invitation } from "@/lib/invitations";
import { revealsCoverPhoto } from "@/lib/cover-focus";

export type EnvelopeState = 'closed' | 'opening' | 'open' | 'slid-out';

/** Covers that just fade away; every other style opens as an envelope. */
const FADING_COVERS = new Set(['clean', 'hero', 'gatefold', 'regal']);

/**
 * The cover's opening sequence: the envelope's steps (or the fade for the
 * covers without one), then the cover photo's moment (CoverPhotoReveal,
 * Invitation.splashReveal) when the couple turned it on. Page scroll stays
 * locked until the invitation itself shows.
 */
export function useSplashOpening(inv: Invitation) {
  const [openedByGuest, setOpenedByGuest] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [revealing, setRevealing] = useState(false);
  const [envelopeState, setEnvelopeState] = useState<EnvelopeState>('closed');

  /** The cover has gone: show the invitation, with the cover photo's
   * moment on top of it first when the couple turned that on. */
  const finishOpening = () => {
    setOpenedByGuest(true);
    if (revealsCoverPhoto(inv)) setRevealing(true);
  };

  const openInvite = () => {
    if (inv.splashStyle && FADING_COVERS.has(inv.splashStyle)) {
      setIsClosing(true);
      setTimeout(finishOpening, 800);
      return;
    }

    if (envelopeState !== 'closed') return;
    setEnvelopeState('opening');
    setTimeout(() => {
      setEnvelopeState('open');
      // Hold here, fully risen out of the envelope and unobscured, long
      // enough for the guest to actually read the couple's names and date
      // before the card slides away.
      setTimeout(() => {
        setEnvelopeState('slid-out');
        setIsClosing(true);
        setTimeout(finishOpening, 800);
      }, 2800);
    }, 700);
  };

  // With the splash turned off there's nothing to open: the invitation
  // starts open.
  const isOpened = openedByGuest || inv.showSplash === false;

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
