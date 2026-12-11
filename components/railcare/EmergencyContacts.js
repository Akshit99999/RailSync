import { PhoneCall, ShieldAlert, Stethoscope, Users } from 'lucide-react';
import { railCareContacts } from '@/lib/railcare/helplines';

const ICONS = {
  phone: PhoneCall,
  shield: ShieldAlert,
  medical: Stethoscope,
  users: Users,
};

export default function EmergencyContacts({ compact = false }) {
  const contacts = railCareContacts();

  return (
    <section
      className={`rc-emergency${compact ? ' rc-emergency-compact' : ''}`}
      aria-labelledby="rc-emergency-title"
    >
      <div className="rc-emergency-head">
        <span className="sr-label">Urgent help</span>
        <h2 id="rc-emergency-title">Contact railway staff or emergency services</h2>
      </div>
      <p className="rc-emergency-note">
        For an in-train incident, tell the Train Ticket Examiner or coach attendant as
        well as calling a helpline. Staff at the station help desk can confirm local
        assistance.
      </p>
      <ul className="rc-emergency-list">
        {contacts.filter(Boolean).map((contact) => {
          const Icon = ICONS[contact.icon] || ShieldAlert;
          return (
            <li
              key={contact.id}
              className={`rc-emergency-item rc-emergency-${contact.tone}`}
            >
              <span className="rc-emergency-icon">
                <Icon size={15} aria-hidden="true" />
              </span>
              <span className="rc-emergency-copy">
                <strong>{contact.title}</strong>
                <small>{contact.detail}</small>
              </span>
              {contact.tel ? (
                <a className="rc-emergency-call" href={`tel:${contact.tel}`}>
                  {contact.number}
                </a>
              ) : (
                <span className="rc-emergency-call rc-emergency-call-muted">Ask</span>
              )}
            </li>
          );
        })}
      </ul>
      <p className="rc-emergency-foot">
        Emergency contact guidance only. RailCare does not dispatch help or contact
        emergency services on your behalf.
      </p>
    </section>
  );
}
