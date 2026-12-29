// Shows a spinner on the exact button / field the admin used while that save, edit or delete
// is still waiting for the server. It works for every panel without changing each button:
// it remembers what was last clicked or edited, and when a request starts right after that,
// marks that element with data-busy until all requests have finished (see globals.css).

import { getBusyCount, subscribeBusy } from '@/lib/busy';

const INTERACTIVE = 'button, [role="button"], a, label, input, select, textarea';
/** A request must start this soon after the click to belong to it. */
const LINK_WINDOW_MS = 1500;
/** After a confirm dialog closes, the button that opened it may be this old. */
const CONFIRM_WINDOW_MS = 120_000;
/** Fast saves finish before this and show no spinner at all (no flicker). */
const SHOW_AFTER_MS = 150;

type Recent = { el: HTMLElement; at: number };

function targetFor(node: EventTarget | null): HTMLElement | null {
  if (!(node instanceof Element)) return null;
  const el = node.closest<HTMLElement>(INTERACTIVE);
  if (!el) return null;
  if (el instanceof HTMLInputElement && ['file', 'checkbox', 'radio'].includes(el.type)) {
    // These inputs can't draw a spinner (often hidden): use the label or the box around them.
    return el.closest<HTMLElement>('label') || el.parentElement;
  }
  return el;
}

function inDialog(el: HTMLElement): boolean {
  return !!el.closest('[role="alertdialog"]');
}

function pickTarget(recent: Recent[], now: number): HTMLElement | null {
  const last = recent[recent.length - 1];
  if (!last || now - last.at > LINK_WINDOW_MS) return null;
  if (last.el.isConnected && !inDialog(last.el)) return last.el;
  // The last click was inside a dialog that is closing (e.g. "Delete" in the confirm box):
  // use the button on the page that opened it.
  for (let i = recent.length - 2; i >= 0; i--) {
    const r = recent[i];
    if (now - r.at > CONFIRM_WINDOW_MS) break;
    if (r.el.isConnected && !inDialog(r.el)) return r.el;
  }
  return null;
}

function mark(el: HTMLElement): () => void {
  const style = getComputedStyle(el);
  const prevPosition = el.style.position;
  if (style.position === 'static') el.style.position = 'relative';
  el.style.setProperty('--busy-color', style.color);
  el.setAttribute('data-busy', 'true');
  el.setAttribute('aria-busy', 'true');
  return () => {
    el.removeAttribute('data-busy');
    el.removeAttribute('aria-busy');
    el.style.removeProperty('--busy-color');
    el.style.position = prevPosition;
  };
}

/** Starts watching; returns a function that stops it. Call once (client only). */
export function installBusyTargets(): () => void {
  const recent: Recent[] = [];
  let wasBusy = getBusyCount() > 0;
  let showTimer: number | undefined;
  let unmark: (() => void) | null = null;

  const remember = (e: Event) => {
    if (e instanceof KeyboardEvent && e.key !== 'Enter' && e.key !== ' ') return;
    const source = e instanceof SubmitEvent && e.submitter ? e.submitter : e.target;
    const el = targetFor(source);
    if (!el) return;
    recent.push({ el, at: Date.now() });
    if (recent.length > 6) recent.shift();
  };

  const onBusyChange = () => {
    const busy = getBusyCount() > 0;
    if (busy && !wasBusy) {
      const el = pickTarget(recent, Date.now());
      if (el) {
        showTimer = window.setTimeout(() => {
          showTimer = undefined;
          if (getBusyCount() > 0 && el.isConnected) unmark = mark(el);
        }, SHOW_AFTER_MS);
      }
    } else if (!busy && wasBusy) {
      window.clearTimeout(showTimer);
      showTimer = undefined;
      unmark?.();
      unmark = null;
    }
    wasBusy = busy;
  };

  // Capture phase so we see the element before any handler starts a request.
  const opts = { capture: true, passive: true } as const;
  document.addEventListener('click', remember, opts);
  document.addEventListener('change', remember, opts);
  document.addEventListener('focusout', remember, opts);
  document.addEventListener('keydown', remember, opts);
  document.addEventListener('submit', remember, opts);
  const unsubscribe = subscribeBusy(onBusyChange);

  return () => {
    document.removeEventListener('click', remember, opts);
    document.removeEventListener('change', remember, opts);
    document.removeEventListener('focusout', remember, opts);
    document.removeEventListener('keydown', remember, opts);
    document.removeEventListener('submit', remember, opts);
    unsubscribe();
    window.clearTimeout(showTimer);
    unmark?.();
  };
}
