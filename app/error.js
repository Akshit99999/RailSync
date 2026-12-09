'use client';

import { useEffect } from 'react';

export default function GlobalError({ error, reset }) {
  useEffect(() => {
    console.error('RailSync page error:', error);
  }, [error]);

  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-lg border border-[var(--border-main)] bg-[var(--bg-surface)] p-6 sm:p-8 space-y-4">
        <span className="station-code-pill text-xs">SERVICE NOTICE</span>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-zinc-100">
          This screen could not be displayed
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          A local error interrupted the page. Your saved trains and PNRs are stored on this device and were not affected.
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <button type="button" onClick={() => reset()} className="rail-btn-primary text-xs">
            Try again
          </button>
          <a href="/overview" className="rail-btn-secondary text-xs">
            Back to overview
          </a>
        </div>
      </div>
    </main>
  );
}
