import { useEffect, type KeyboardEvent, type RefObject } from 'react';

/**
 * While `active`, makes every other top-level <body> child inert so only this layer can be reached.
 * Works for stacked layers (drawer → confirm dialog): each layer restores only what it changed.
 * The layer element must be the portal's outermost element (a direct child of <body>).
 * Elements marked `data-inert-exempt` (the toast live region) stay reachable.
 */
export function useInertOutside(active: boolean, layerRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const layer = layerRef.current;
    if (!active || !layer) return;
    const changed: Element[] = [];
    for (const el of Array.from(document.body.children)) {
      if (el === layer || el.hasAttribute('inert') || el.hasAttribute('data-inert-exempt')) continue;
      if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE') continue;
      el.setAttribute('inert', '');
      changed.push(el);
    }
    return () => changed.forEach((el) => el.removeAttribute('inert'));
  }, [active, layerRef]);
}

// :disabled (not [disabled]) so inputs disabled through a <fieldset disabled> are skipped too.
// Only the checked radio of a group is in the tab order.
const FOCUSABLE =
  'button:not(:disabled), [href], input:not(:disabled):not([type="radio"]), input[type="radio"]:checked:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

/** Keeps Tab / Shift+Tab inside `container` (call from its onKeyDown). */
export function trapTab(event: KeyboardEvent, container: HTMLElement | null) {
  if (event.key !== 'Tab' || !container) return;
  const focusable = [...container.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null || el === document.activeElement);
  const first = focusable[0];
  const last = focusable.at(-1);
  if (!first || !last) {
    event.preventDefault();
    return;
  }
  const active = document.activeElement;
  if (event.shiftKey && (active === first || active === container || !container.contains(active))) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (active === last || !container.contains(active))) {
    event.preventDefault();
    first.focus();
  }
}
