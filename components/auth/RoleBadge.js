import { Gauge, ShieldCheck, Ticket } from 'lucide-react';

const LABELS = {
  passenger: 'Passenger',
  operator: 'Operator',
  admin: 'Admin',
};

const ICONS = {
  passenger: Ticket,
  operator: Gauge,
  admin: ShieldCheck,
};

export default function RoleBadge({ role = 'passenger', className = '' }) {
  const Icon = ICONS[role] || Ticket;
  return (
    <span className={`role-badge role-badge--${role} ${className}`.trim()}>
      <Icon size={11} aria-hidden="true" />
      {LABELS[role] || 'Passenger'}
    </span>
  );
}
