/**
 * Reviewed general travel-health content. This is plain information only:
 * no diagnosis, dosage guidance, or symptom checking.
 */

export const HEALTH_DISCLAIMER =
  'General travel-health information only. This is not medical advice, diagnosis, or a substitute for professional care. In an emergency, contact railway staff or emergency services.';

export const ARTICLES = [
  {
    slug: 'before-you-travel',
    title: 'Before you travel: a health and access checklist',
    summary:
      'Simple preparations that make a rail journey easier, especially when you use assistance services or carry medicines.',
    reviewedAt: '2026-11-18',
    reviewNote: 'Reviewed for plain language and for consistency with Indian Railways passenger guidance.',
    tags: ['Planning', 'Accessibility'],
    sections: [
      {
        heading: 'Plan assistance early',
        body: [
          'If you need wheelchair assistance, a step-free route, or help boarding, request it with the railway before the day of travel where possible. RailCare can show which stations list assistance, but a listing is not a booking.',
          'Carry the name and number of a trusted contact, and keep your tickets and identity documents where you can reach them without unpacking everything.',
        ],
      },
      {
        heading: 'Pack medicines sensibly',
        body: [
          'Keep regular medicines in your hand luggage rather than checked baggage, in their original labelled packaging. A short written list of what you take can help staff or a clinician if you need care away from home.',
          'If you use a device such as an inhaler or insulin pen, keep it with you and check the storage instructions before a long journey.',
        ],
      },
      {
        heading: 'Check the route, not just the train',
        body: [
          'Long halts, early-morning departures, and platform changes are easier to manage when you know the stops in advance. RailCare shows scheduled stops and the facilities recorded at each one.',
          'A missing facility listing is a coverage gap, not proof that the facility does not exist. Confirm with station staff.',
        ],
      },
    ],
  },
  {
    slug: 'medicines-on-the-move',
    title: 'Travelling with medicines',
    summary:
      'How to keep medicines usable and accessible during a long journey, and what to tell staff if you need help.',
    reviewedAt: '2026-11-18',
    reviewNote: 'Reviewed for accuracy about storage and hand-luggage practice. No dosage guidance is given.',
    tags: ['Medicines'],
    sections: [
      {
        heading: 'Keep them with you',
        body: [
          'Medicines that you might need during the journey belong in the bag you keep at your seat, not in luggage stored far away. Heat, sunlight, and moisture are the usual risks on a train, so avoid leaving medicines on a sunny seat or near a window for long periods.',
        ],
      },
      {
        heading: 'Carry the essentials',
        body: [
          'A small pouch with your regular medicines, a copy of the prescription or a doctor’s letter, and any device you rely on is usually enough. If you use refrigerated medicine, ask your clinician or pharmacist how it should be carried before you travel.',
        ],
      },
      {
        heading: 'If you need help',
        body: [
          'Tell the Train Ticket Examiner or coach attendant if you feel unwell or need a medicine from your bag. Staff can alert a doctor at the next scheduled halt, but they cannot give you medical advice or supply prescription medicines.',
        ],
      },
    ],
  },
  {
    slug: 'heat-and-dehydration',
    title: 'Heat, dehydration, and long journeys',
    summary:
      'Practical ways to stay comfortable in hot weather and crowded coaches, and when to ask for help.',
    reviewedAt: '2026-11-20',
    reviewNote: 'Reviewed for general heat-safety wording; no treatment instructions are included.',
    tags: ['Comfort', 'Summer'],
    sections: [
      {
        heading: 'Drink regularly',
        body: [
          'Carry water and drink before you feel thirsty, especially on long daytime journeys. Alcohol and very sugary drinks are poor choices for hydration in hot weather.',
        ],
      },
      {
        heading: 'Use the shade and the fan',
        body: [
          'Keep the window blind or curtain partly closed on the sunny side, and use the coach fan or air conditioning as available. Loose, light clothing helps more than tight layers.',
        ],
      },
      {
        heading: 'When to seek help',
        body: [
          'Confusion, fainting, a very fast heartbeat, or an inability to keep fluids down are reasons to ask railway staff for help and to contact emergency services if symptoms are severe. RailCare does not assess symptoms.',
        ],
      },
    ],
  },
  {
    slug: 'motion-sickness',
    title: 'Motion sickness on trains',
    summary:
      'General comfort measures for travel sickness, and how to plan seating if you are prone to it.',
    reviewedAt: '2026-11-20',
    reviewNote: 'Reviewed for general comfort guidance. No medicines or doses are recommended.',
    tags: ['Comfort'],
    sections: [
      {
        heading: 'Choose your seat with care',
        body: [
          'Many travellers find a seat facing forward, near a window, and toward the middle of the coach more comfortable. Fresh air and a view of the horizon can help; reading or looking at a phone can make symptoms worse.',
        ],
      },
      {
        heading: 'Take breaks at halts',
        body: [
          'At longer station halts, standing up, walking a little on the platform, and getting fresh air often helps. Keep an eye on the departure announcement or ask staff how long the halt is.',
        ],
      },
      {
        heading: 'Ask before you need it',
        body: [
          'If you know motion sickness affects you, speak to your clinician or pharmacist before travelling about suitable options. Railway staff can help you find a seat or water, but cannot advise on medicines.',
        ],
      },
    ],
  },
  {
    slug: 'accessibility-planning',
    title: 'Planning an accessible journey',
    summary:
      'What to confirm before travelling when you use a wheelchair, need step-free routes, or rely on lifts.',
    reviewedAt: '2026-11-22',
    reviewNote: 'Reviewed with reference to the facilities RailCare records. Listings do not imply a booking.',
    tags: ['Accessibility', 'Planning'],
    sections: [
      {
        heading: 'Check the station, not only the train',
        body: [
          'Accessibility depends on the station as much as the train. RailCare lists step-free entrances, lifts, ramps, accessible toilets, and wheelchair assistance where records exist, along with each record’s source and verification state.',
        ],
      },
      {
        heading: 'Confirm the last step with staff',
        body: [
          'Platforms and lift availability can change on the day. Confirm the route with the station help desk when you arrive, and ask about the gap between the platform and the coach if you use a wheelchair.',
        ],
      },
      {
        heading: 'Boarding guidance is not a guarantee',
        body: [
          'Coach-position guidance in RailCare is sample data unless an operator has verified it. Use it to plan, then confirm the platform and assistance point with station staff.',
        ],
      },
    ],
  },
  {
    slug: 'when-to-seek-help',
    title: 'When to ask railway staff for help',
    summary:
      'How to raise a concern during a journey, and which contact to use for which kind of problem.',
    reviewedAt: '2026-11-22',
    reviewNote: 'Reviewed for escalation wording. RailCare does not dispatch help.',
    tags: ['Safety', 'Emergency'],
    sections: [
      {
        heading: 'Start with staff on the train',
        body: [
          'For most problems during a journey, tell the Train Ticket Examiner, coach attendant, or on-board staff first. They can arrange assistance at an upcoming station and alert the right service.',
          'For an incident at a station, the station help desk is usually the fastest route to local assistance.',
        ],
      },
      {
        heading: 'Use the helplines for the right purpose',
        body: [
          'RailMadad 139 covers passenger assistance, complaints, and medical coordination. Emergency medical services are on 108, national emergency services on 112, and the Railway Protection Force on 182 for security concerns.',
          'RailCare does not contact any of these services for you. The numbers open your phone’s dialler so you can call.',
        ],
      },
      {
        heading: 'Say what you need, where you are',
        body: [
          'When you call or speak to staff, give the train number, your coach, the last station passed, and the next scheduled stop if you know it. The quick-help card in RailCare holds exactly those journey facts so you can share them without exposing ticket or health details.',
        ],
      },
    ],
  },
];

export function listArticles() {
  return ARTICLES.map(({ slug, title, summary, reviewedAt, tags }) => ({
    slug,
    title,
    summary,
    reviewedAt,
    tags,
  }));
}

export function getArticle(slug) {
  return ARTICLES.find((article) => article.slug === slug) || null;
}
