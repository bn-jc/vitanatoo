"use client";
import { useEffect, useRef, type RefObject } from "react";

// Open dialogs, innermost last: only the top one answers Escape and Tab, so a
// confirmation opened over the guest drawer closes alone.
const openDialogs: object[] = [];

// The key a dialog's own history entry carries (see "back closes it" below).
const HISTORY_KEY = "__dashboardDialog";

const FOCUSABLE ='a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])';

// Hidden controls don't take part in the Tab cycle. checkVisibility() is
// missing in older browsers (and jsdom): there, every control counts.
const isShown = (n: HTMLElement) => typeof n.checkVisibility !== "function" || n.checkVisibility();

/**
 * Keyboard behaviour every dashboard dialog and drawer shares, for the
 * element `ref` points at (give it role="dialog", aria-modal and
 * tabIndex={-1}): while `open`, focus moves into it (to an [autofocus] /
 * [data-autofocus] element, else the dialog itself), Tab stays inside, Escape
 * calls `onClose` (pass none while closing isn't allowed, e.g. mid-send), and
 * on close focus goes back to whatever opened it.
 */
export function useDialogA11y(ref: RefObject<HTMLElement | null>, open: boolean, onClose?: () => void) {
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);

  // The browser's back (a phone's swipe back included) closes the dialog
  // instead of leaving the page: opening it adds a history entry at the same
  // address, going back from that entry closes it, and closing it any other
  // way (X, Escape, saving) takes that entry away again. A dialog that can't
  // be closed when it opens (a send in progress) adds none.
  const closable = !!onClose;
  useEffect(() => {
    if (!open || !closable) return;
    const marker = `dialog-${Math.random().toString(36).slice(2)}`;
    let pushed = false;
    let closedByBack = false;
    const onPop = () => {
      if (window.history.state?.[HISTORY_KEY] === marker) return;
      closedByBack = true;
      closeRef.current?.();
    };
    // Deferred, so React's dev double-mount (mount, unmount, mount) pushes
    // only once.
    const timer = window.setTimeout(() => {
      window.history.pushState({ ...window.history.state, [HISTORY_KEY]: marker }, "");
      pushed = true;
      window.addEventListener("popstate", onPop);
    }, 0);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("popstate", onPop);
      // Still on this dialog's entry: it closed by X/Escape/saving, so step
      // back over the entry it added. (If the dialog closed because the page
      // navigated somewhere, that entry is no longer current: leave it.)
      if (pushed && !closedByBack && window.history.state?.[HISTORY_KEY] === marker) window.history.back();
    };
  }, [open, closable]);

  useEffect(() => {
    if (!open) return;
    const token = {};
    openDialogs.push(token);
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const el = ref.current;
    if (el && !el.contains(document.activeElement)) {
      const first = el.querySelector<HTMLElement>("[autofocus], [data-autofocus]");
      (first ?? el).focus({ preventScroll: true });
    }

    const onKey = (e: KeyboardEvent) => {
      if (openDialogs[openDialogs.length - 1] !== token) return;
      const dialog = ref.current;
      if (e.key === "Escape") {
        // An inner control that handled Escape itself (e.g. cancelling an
        // inline rename) calls preventDefault: leave the dialog open.
        if (!closeRef.current || e.defaultPrevented) return;
        e.preventDefault();
        e.stopPropagation();
        closeRef.current();
        return;
      }
      if (e.key !== "Tab" || !dialog) return;
      const items = [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(n => isShown(n) || n === document.activeElement);
      if (items.length === 0) { e.preventDefault(); dialog.focus(); return; }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || active === dialog || !dialog.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !dialog.contains(active))) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      const i = openDialogs.indexOf(token);
      if (i >= 0) openDialogs.splice(i, 1);
      if (opener && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, [open, ref]);
}
