/**
 * Remembers whether the last user input was a pointer or the keyboard, so focus can be returned
 * after a dialog/menu closes without drawing a focus ring for mouse users (like :focus-visible).
 */
let lastInputWasPointer = false;

if (typeof document !== 'undefined') {
  document.addEventListener('pointerdown', () => (lastInputWasPointer = true), true);
  document.addEventListener('keydown', () => (lastInputWasPointer = false), true);
}

export function restoreFocus(element: HTMLElement | null | undefined) {
  if (!element?.isConnected) return;
  // `focusVisible` is a newer FocusOptions member; browsers without it simply ignore it.
  element.focus({ focusVisible: !lastInputWasPointer } as FocusOptions);
}
