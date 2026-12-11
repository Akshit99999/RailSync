/**
 * Shared emergency guidance for RailCare blocks and the global 139 Help drawer.
 * Keep numbers and wording consistent between both surfaces.
 */

export const STATION_HELP = {
  id: 'station_help',
  title: 'Station help desk',
  detail: 'Ask railway staff at the station first.',
  badge: 'STATION',
  icon: 'shield',
  tone: 'neutral',
};

export const HELPLINES = [
  {
    id: 'railmadad',
    title: 'RailMadad 139',
    number: '139',
    tel: '139',
    detail: 'Indian Railways passenger assistance helpline.',
    description:
      '24x7 all-in-one helpline for security, medical aid, accident information, complaints, and general inquiries.',
    badge: 'NATIONAL 24X7',
    icon: 'phone',
    tone: 'yellow',
  },
  {
    id: 'rpf',
    title: 'Railway Protection Force (RPF)',
    number: '182',
    tel: '182',
    detail: 'Security and passenger protection.',
    description:
      'Emergency security and passenger protection against harassment, theft, or track trespassing.',
    badge: 'SECURITY',
    icon: 'shield',
    tone: 'yellow',
  },
  {
    id: 'women_safety',
    title: 'Women passenger safety desk',
    number: '139 (Option 1)',
    tel: '139',
    detail: 'Assistance under Operation Meri Saheli.',
    description:
      'Dedicated assistance under Operation Meri Saheli for women travelling solo.',
    badge: 'WOMEN SAFETY',
    icon: 'users',
    tone: 'neutral',
  },
  {
    id: 'medical',
    title: 'Medical emergency 108',
    number: '108',
    tel: '108',
    detail: 'Emergency medical services.',
    description:
      'Emergency medical services. On a train, also alert the Train Superintendent or Ticket Examiner so a doctor can attend at the next halt.',
    badge: 'MEDICAL AID',
    icon: 'medical',
    tone: 'red',
  },
  {
    id: 'national',
    title: 'National emergency 112',
    number: '112',
    tel: '112',
    detail: 'Police, fire, and immediate danger.',
    description: 'Police, fire, and immediate danger anywhere in India.',
    badge: 'NATIONAL',
    icon: 'shield',
    tone: 'red',
  },
];

/** Compact list used inside RailCare pages. */
export function railCareContacts() {
  const byId = Object.fromEntries(HELPLINES.map((line) => [line.id, line]));
  return [STATION_HELP, byId.railmadad, byId.medical, byId.national];
}

/** Rich list used by the global emergency drawer. */
export function drawerHelplines() {
  return HELPLINES;
}
