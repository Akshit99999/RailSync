'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';

const TABS = [
  { href: '/railcare', label: 'Journey' },
  { href: '/railcare/directory', label: 'Stations' },
  { href: '/railcare/health', label: 'Travel health' },
  { href: '/railcare/reports', label: 'Reports' },
  { href: '/railcare/preferences', label: 'Preferences' },
];

function isActive(pathname, href) {
  if (href === '/railcare') return pathname === '/railcare';
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function RailCareTabs() {
  const pathname = usePathname();
  const params = useSearchParams();

  // Carry the selected journey between tabs, nothing else.
  const journeyParams = new URLSearchParams();
  ['train', 'date', 'coach', 'stop'].forEach((key) => {
    const value = params.get(key);
    if (value) journeyParams.set(key, value);
  });
  const journeyQuery = journeyParams.toString();

  return (
    <nav className="rc-tabs rc-tabs-workspace" aria-label="RailCare sections">
      {TABS.map((tab) => {
        const active = isActive(pathname, tab.href);
        const href = journeyQuery ? `${tab.href}?${journeyQuery}` : tab.href;
        return (
          <Link
            key={tab.href}
            href={href}
            className={active ? 'is-active' : undefined}
            aria-current={active ? 'page' : undefined}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
