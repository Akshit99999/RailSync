'use client';

import { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, ExternalLink, Key, X } from 'lucide-react';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import { useDialogFocus } from '@/hooks/useDialogFocus';

export default function ApiKeyModal({ isOpen, onClose }) {
  const [status, setStatus] = useState({ configured: false, maskedKey: null, mode: 'TELEMETRY_SIMULATOR_MODE' });
  const [loadError, setLoadError] = useState(false);
  const dialogRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;

    const controller = new AbortController();
    setLoadError(false);

    fetch('/api/config', { signal: controller.signal })
      .then((response) => response.json())
      .then((data) => setStatus(data))
      .catch((error) => {
        if (error.name !== 'AbortError') setLoadError(true);
      });

    return () => controller.abort();
  }, [isOpen]);

  useEscapeKey(isOpen, onClose);
  useDialogFocus(isOpen, dialogRef);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 dark:bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Data provider settings"
        className="station-signboard max-w-lg w-full max-h-[90vh] overflow-y-auto rounded-xl p-6 relative shadow-2xl border-2 border-yellow-400 dark:border-station-yellow bg-white dark:bg-zinc-950"
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-800 dark:hover:text-white p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
          aria-label="Close provider settings"
        >
          <X size={18} />
        </button>

        <div className="flex items-center gap-3 pb-4 border-b border-slate-200 dark:border-zinc-800 pr-8">
          <div className="w-10 h-10 rounded-lg bg-station-yellow text-black flex items-center justify-center font-bold shadow-sm shrink-0">
            <Key size={20} />
          </div>
          <div className="min-w-0">
            <h3 className="text-lg font-black text-slate-900 dark:text-white font-mono">
              DATA PROVIDER
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Provider credentials are configured on the server.
            </p>
          </div>
        </div>

        <div className="mt-4 p-3.5 bg-slate-50 dark:bg-zinc-900 rounded-lg border border-slate-200 dark:border-zinc-800 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <span className="text-slate-600 dark:text-zinc-400 font-bold">OPERATIONAL STATUS:</span>
            <div className="flex items-center gap-1.5">
              <span className={`signal-lamp ${status.configured ? 'green' : 'amber'} signal-pulse`} />
              <span className={`font-bold ${status.configured ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-700 dark:text-station-yellow'}`}>
                {status.configured ? 'PROVIDER CONNECTED' : 'SIMULATOR ACTIVE'}
              </span>
            </div>
          </div>

          {status.configured && status.maskedKey && (
            <div className="text-xs font-mono text-slate-700 dark:text-zinc-300 pt-1 border-t border-slate-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
              <span className="text-slate-500 dark:text-zinc-500">Active key:</span>
              <span className="text-amber-700 dark:text-station-yellow font-bold break-all">{status.maskedKey}</span>
            </div>
          )}

          {!status.configured && (
            <p className="text-[11px] text-slate-500 dark:text-zinc-400 pt-1">
              Currently serving built-in sample data for trains, stations, and PNRs.
            </p>
          )}
        </div>

        {loadError && (
          <div className="mt-3 p-3 rounded-md text-xs flex items-center gap-2 bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-800">
            <AlertCircle size={16} className="shrink-0" />
            <span>Could not read provider status. Try again later.</span>
          </div>
        )}

        <div className="mt-4 p-3.5 rounded-lg border border-amber-200 dark:border-zinc-800 bg-amber-50/60 dark:bg-zinc-900 text-xs space-y-2">
          <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-zinc-200">
            <CheckCircle2 size={14} className="text-emerald-500 shrink-0" />
            <span>How to connect a provider</span>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-600 dark:text-zinc-400">
            Add <code className="font-mono break-all">RAILKIT_API_KEY</code> to the server environment
            (for local use, <code className="font-mono">.env.local</code>), then restart the app.
            Keys are never entered in or stored by the browser.
          </p>
          <a
            href="https://railkit.rajivdubey.dev/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs text-sky-600 dark:text-sky-400 hover:underline font-mono font-bold"
          >
            <span>Provider documentation</span>
            <ExternalLink size={12} />
          </a>
        </div>

        <div className="mt-5 flex justify-end">
          <button type="button" onClick={onClose} className="rail-btn-secondary text-xs">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
