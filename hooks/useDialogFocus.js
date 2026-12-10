'use client';

import { useEffect } from 'react';
import { isTopLayer } from './dialogStack';

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

/**
 * Move focus into an open dialog, keep Tab inside it, and restore focus to the
 * trigger when it closes. Only the topmost layer traps Tab so stacked dialogs
 * (e.g. a pass over the cart) do not fight over focus.
 */
export function useDialogFocus(active, containerRef, layerId) {
  useEffect(() => {
    if (!active) return undefined;

    const container = containerRef.current;
    if (!container) return undefined;

    const previouslyFocused = document.activeElement;
    const focusables = () => Array.from(container.querySelectorAll(FOCUSABLE));

    const first = focusables()[0];
    (first || container).focus?.();

    const handleKeyDown = (event) => {
      if (event.key !== 'Tab') return;
      if (layerId && !isTopLayer(layerId)) return;

      const items = focusables();
      if (items.length === 0) {
        event.preventDefault();
        return;
      }

      const firstItem = items[0];
      const lastItem = items[items.length - 1];

      if (event.shiftKey && document.activeElement === firstItem) {
        event.preventDefault();
        lastItem.focus();
      } else if (!event.shiftKey && document.activeElement === lastItem) {
        event.preventDefault();
        firstItem.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus();
    };
  }, [active, containerRef, layerId]);
}
