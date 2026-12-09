'use client';

import { useEffect } from 'react';

/**
 * Close a drawer or modal with the Escape key.
 * Only attaches the listener while the surface is open.
 */
export function useEscapeKey(active, onEscape) {
  useEffect(() => {
    if (!active) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onEscape();
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [active, onEscape]);
}
