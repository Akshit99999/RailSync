export const FACILITY_TYPES = [
  'medical_room',
  'first_aid',
  'help_desk',
  'lift',
  'ramp',
  'accessible_toilet',
  'wheelchair_assistance',
  'accessible_entrance',
  'waiting_room',
  'drinking_water',
  'other',
];

export const FACILITY_TYPE_LABELS = {
  medical_room: 'Medical room',
  first_aid: 'First aid',
  help_desk: 'Help desk',
  lift: 'Lift',
  ramp: 'Ramp',
  accessible_toilet: 'Accessible toilet',
  wheelchair_assistance: 'Wheelchair assistance',
  accessible_entrance: 'Accessible entrance',
  waiting_room: 'Waiting room',
  drinking_water: 'Drinking water',
  other: 'Other passenger service',
};

export const FACILITY_STATUSES = ['available', 'limited', 'unavailable', 'unknown'];

export const FACILITY_STATUS_LABELS = {
  available: 'Available',
  limited: 'Limited',
  unavailable: 'Unavailable',
  unknown: 'Availability unknown',
};

export const VERIFICATION_STATUSES = ['unverified', 'verified'];

export const ACCESS_TAGS = [
  'step_free',
  'lift',
  'ramp',
  'accessible_toilet',
  'wheelchair_assistance',
  'hearing_support',
  'visual_support',
  'staffed',
  'medical',
  'seating',
  'water',
  'baby_care',
];

export const ACCESS_TAG_LABELS = {
  step_free: 'Step-free',
  lift: 'Lift',
  ramp: 'Ramp',
  accessible_toilet: 'Accessible toilet',
  wheelchair_assistance: 'Wheelchair assistance',
  hearing_support: 'Hearing support',
  visual_support: 'Visual support',
  staffed: 'Staffed',
  medical: 'Medical',
  seating: 'Seating',
  water: 'Drinking water',
  baby_care: 'Baby care',
};

export const NEEDS = {
  medical: {
    label: 'Medical help',
    types: ['medical_room', 'first_aid'],
  },
  help: {
    label: 'Help desk',
    types: ['help_desk'],
  },
  step_free: {
    label: 'Step-free access',
    types: ['lift', 'ramp'],
    tags: ['step_free'],
  },
  accessible_toilet: {
    label: 'Accessible toilet',
    types: ['accessible_toilet'],
  },
  wheelchair: {
    label: 'Wheelchair assistance',
    types: ['wheelchair_assistance'],
  },
  hearing: {
    label: 'Hearing support',
    tags: ['hearing_support'],
  },
  visual: {
    label: 'Visual support',
    tags: ['visual_support'],
  },
};

export const COVERAGE_NEEDS = ['medical', 'help', 'step_free', 'accessible_toilet', 'wheelchair'];

export const COVERAGE_STATUSES = ['covered', 'partial', 'not_covered'];

export const REPORT_TYPES = ['missing', 'unavailable', 'incorrect', 'other'];

export const REPORT_TYPE_LABELS = {
  missing: 'Facility is missing',
  unavailable: 'Facility is unavailable',
  incorrect: 'Description is incorrect',
  other: 'Other issue',
};

export const REPORT_STATUSES = ['unverified', 'reviewing', 'resolved', 'rejected'];

export const REPORT_STATUS_LABELS = {
  unverified: 'Unverified',
  reviewing: 'Reviewing',
  resolved: 'Resolved',
  rejected: 'Rejected',
};

export const BOARDING_POSITIONS = ['front', 'middle', 'rear', 'unknown'];

export const EXTRA_BOARDING_OPTIONS = [0, 15, 30, 45];

export const RAILCARE_PAGE_SIZE = 25;

export const MAX_REPORT_DETAILS = 1000;

export const SAMPLE_TRAIN_NUMBERS = ['12952', '22436', '12002'];
