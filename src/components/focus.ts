import { AccessibilityInfo, type GestureResponderEvent } from 'react-native';
import type { RefObject } from 'react';

type Target = Parameters<typeof AccessibilityInfo.sendAccessibilityEvent>[0];

// Resolve the ref after the next commit. An unmounted destination needs no event.
export function focusAfterLayout(ref: RefObject<Target | null>) {
  requestAnimationFrame(() => {
    if (ref.current) AccessibilityInfo.sendAccessibilityEvent(ref.current, 'focus');
  });
}

// Capture the native host during dispatch, before React clears currentTarget.
export function opener(event: GestureResponderEvent) {
  const host = event?.currentTarget;
  return () => {
    if (host && typeof host !== 'number') AccessibilityInfo.sendAccessibilityEvent(host, 'focus');
  };
}
