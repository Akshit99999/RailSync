import SiteChrome from '@/components/SiteChrome';

export default function PageShell({ user = null, children }) {
  return <SiteChrome user={user}>{children}</SiteChrome>;
}
