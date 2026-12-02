export const CLIENT_STATUSES = [
  { value: 'active', label: 'Active', tone: 'teal' },
  { value: 'waitlist', label: 'Waitlist', tone: 'coral' },
  { value: 'discharged', label: 'Discharged', tone: 'stone' },
];

export const APPOINTMENT_STATUSES = [
  { value: 'scheduled', label: 'Scheduled', tone: 'navy' },
  { value: 'confirmed', label: 'Confirmed', tone: 'teal' },
  { value: 'completed', label: 'Completed', tone: 'stone' },
  { value: 'cancelled', label: 'Cancelled', tone: 'red' },
  { value: 'no_show', label: 'No-show', tone: 'coral' },
];

export const LOCATION_TYPES = [
  { value: 'rooms', label: 'Practice rooms' },
  { value: 'home', label: 'Home visit' },
  { value: 'school', label: 'School' },
  { value: 'work', label: 'Workplace' },
  { value: 'virtual', label: 'Virtual' },
  { value: 'other', label: 'Other' },
];

export const INVOICE_STATUSES = [
  { value: 'draft', label: 'Draft', tone: 'stone' },
  { value: 'issued', label: 'Issued', tone: 'coral' },
  { value: 'paid', label: 'Paid', tone: 'teal' },
  { value: 'void', label: 'Void', tone: 'red' },
];

export const PAYMENT_METHODS = [
  { value: 'private', label: 'Private' },
  { value: 'medical_aid', label: 'Medical aid' },
  { value: 'other', label: 'Other (e.g. RAF, COID)' },
];

export const labelOf = (list, value) => list.find((x) => x.value === value)?.label ?? value;
export const toneOf = (list, value) => list.find((x) => x.value === value)?.tone ?? 'stone';
