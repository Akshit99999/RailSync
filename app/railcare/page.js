import PageShell from '@/components/PageShell';
import RailCareDesk from '@/components/RailCareDesk';
import { getCurrentUser } from '@/lib/auth/session';

export const metadata = {
  title: 'RailCare · Passenger support',
  description: 'Journey-aware station health, accessibility, and passenger support information.',
};

export default async function RailCarePage() {
  const user = await getCurrentUser();
  return <PageShell user={user}><RailCareDesk user={user} /></PageShell>;
}
