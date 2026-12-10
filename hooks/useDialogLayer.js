'use client';

import { useEffect, useId } from 'react';
import { pushLayer } from './dialogStack';

/**
 * Register an open dialog as the current topmost layer.
 * Returns a stable layer id for useEscapeKey/useDialogFocus.
 */
export function useDialogLayer(active) {
  const layerId = useId();

  useEffect(() => {
    if (!active) return undefined;
    return pushLayer(layerId);
  }, [active, layerId]);

  return layerId;
}
