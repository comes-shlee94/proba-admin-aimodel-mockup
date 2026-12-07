import { useSyncExternalStore } from 'react';

/**
 * Mirrors the real app's toast store (zustand `useToastStore`):
 * 3 s default duration, a repeated identical toast only restarts its timer,
 * and at most 3 toasts stay on screen.
 */
export type ToastVariant = 'info' | 'warning' | 'success';

export interface ToastItem {
  id: number;
  message: string;
  variant: ToastVariant;
}

const MAX_TOASTS = 3;
const DEFAULT_DURATION = 3000;

let nextId = 1;
let toasts: ToastItem[] = [];
const timers = new Map<number, ReturnType<typeof setTimeout>>();
const listeners = new Set<() => void>();

function emit(next: ToastItem[]) {
  toasts = next;
  listeners.forEach((listener) => listener());
}

function schedule(id: number, duration: number) {
  clearTimeout(timers.get(id));
  timers.set(
    id,
    setTimeout(() => dismiss(id), duration),
  );
}

export function dismiss(id: number) {
  clearTimeout(timers.get(id));
  timers.delete(id);
  emit(toasts.filter((t) => t.id !== id));
}

export function toast(message: string, variant: ToastVariant = 'info', duration = DEFAULT_DURATION) {
  const same = (t: ToastItem) => t.message === message && t.variant === variant;
  const last = toasts.at(-1);
  if (last && same(last)) {
    schedule(last.id, duration);
    return;
  }
  const previous = toasts.find(same);
  if (previous) {
    clearTimeout(timers.get(previous.id));
    timers.delete(previous.id);
  }
  const id = nextId++;
  const next = [...toasts.filter((t) => !same(t)), { id, message, variant }];
  for (const dropped of next.slice(0, Math.max(0, next.length - MAX_TOASTS))) {
    clearTimeout(timers.get(dropped.id));
    timers.delete(dropped.id);
  }
  emit(next.slice(-MAX_TOASTS));
  schedule(id, duration);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useToasts(): ToastItem[] {
  return useSyncExternalStore(subscribe, () => toasts, () => toasts);
}
