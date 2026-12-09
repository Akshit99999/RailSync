import Link from 'next/link';

export const metadata = {
  title: 'Page not found — RailSync',
};

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-lg border border-[var(--border-main)] bg-[var(--bg-surface)] p-6 sm:p-8 space-y-4">
        <span className="station-code-pill text-xs">404 · NO SUCH PLATFORM</span>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-zinc-100">
          This page is not on the timetable
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          The address you opened does not match a RailSync screen. The journey tools are still available.
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <a href="/overview" className="rail-btn-primary text-xs">
            Open RailSync
          </a>
          <Link href="/" className="rail-btn-secondary text-xs">
            Brand home
          </Link>
        </div>
      </div>
    </main>
  );
}
