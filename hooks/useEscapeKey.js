'use client';

import { useEffect, useRef } from 'react';
import { isTopLayer } from './dialogStack';

/**
 * Close a drawer or modal with the Escape key.
 * Only attaches the listener while the surface is open, and only the topmost
 * dialog layer responds so stacked dialogs close one at a time.
 */
export function useEscapeKey(active, onEscape, layerId) {
  const onEscapeRef = useRef(onEscape);

  useEffect(() => {
    onEscapeRef.current = onEscape;
  }, [onEscape]);

  useEffect(() => {
    if (!active) return undefined;

    const handleKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      if (layerId && !isTopLayer(layerId)) return;
      onEscapeRef.current();
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [active, layerId]);
}
