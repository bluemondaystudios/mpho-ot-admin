import { addDays, setHours, setMinutes, startOfDay, subDays } from 'date-fns';

const id = () => crypto.randomUUID();
const at = (dayOffset, h, m = 0) => setMinutes(setHours(startOfDay(addDays(new Date(), dayOffset)), h), m).toISOString();
const plus = (iso, min) => new Date(new Date(iso).getTime() + min * 60000).toISOString();
const ymd = (d) => d.toISOString().slice(0, 10);

/** Fictional demo data so the app is explorable before Supabase is connected. */
export function buildSeed() {
  const svc = [
    { id: id(), name: 'Initial assessment', tariff_code: '', default_duration_min: 90, default_price: 1200, active: true },
    { id: id(), name: 'Follow-up therapy session', tariff_code: '', default_duration_min: 60, default_price: 750, active: true },
    { id: id(), name: 'School readiness assessment', tariff_code: '', default_duration_min: 120, default_price: 1500, active: true },
    { id: id(), name: 'Home modification assessment', tariff_code: '', default_duration_min: 120, default_price: 1400, active: true },
    { id: id(), name: 'Functional capacity evaluation', tariff_code: '', default_duration_min: 180, default_price: 2500, active: true },
    { id: id(), name: 'Report writing', tariff_code: '', default_duration_min: 60, default_price: 650, active: true },
  ];
  const base = { payment_method: 'private', status: 'active', consent_popia: true, consent_date: ymd(subDays(new Date(), 30)) };
  const clients = [
    { ...base, id: id(), first_name: 'Lerato', last_name: 'Demo', date_of_birth: '2019-04-12', guardian_name: 'Naledi Demo', guardian_relationship: 'Mother', guardian_phone: '082 000 0001', school: 'Sunnyside Primary', grade: 'Grade R', referral_source: 'Teacher', diagnosis: 'Fine motor delay', icd10_codes: 'F82' },
    { ...base, id: id(), first_name: 'Thabo', last_name: 'Example', date_of_birth: '1978-09-03', phone: '083 000 0002', email: 'thabo@example.com', address: '12 Example St, Hatfield', payment_method: 'medical_aid', medical_aid_scheme: 'Demo Health', medical_aid_number: '000111222', main_member_name: 'Thabo Example', dependant_code: '00', referral_source: 'Orthopaedic surgeon', diagnosis: 'Post-op hand rehabilitation', icd10_codes: 'S62.6' },
    { ...base, id: id(), first_name: 'Anna', last_name: 'Sample', date_of_birth: '1951-01-22', phone: '084 000 0003', address: '4 Sample Ave, Arcadia', referral_source: 'Family', diagnosis: 'Falls risk — home assessment', status: 'waitlist' },
  ];
  const [lerato, thabo, anna] = clients;
  const appt = (client, service, startsAt, extra = {}) => ({
    id: id(), client_id: client.id, service_id: service.id, starts_at: startsAt, ends_at: plus(startsAt, service.default_duration_min),
    location_type: 'rooms', status: 'scheduled', ...extra,
  });
  const appointments = [
    appt(lerato, svc[2], at(-7, 9), { location_type: 'school', location_address: 'Sunnyside Primary', status: 'completed' }),
    appt(thabo, svc[0], at(-5, 14), { status: 'completed' }),
    appt(thabo, svc[1], at(0, 10), { status: 'confirmed' }),
    appt(lerato, svc[1], at(0, 14, 30), { location_type: 'school', location_address: 'Sunnyside Primary' }),
    appt(anna, svc[3], at(2, 9), { location_type: 'home', location_address: anna.address }),
    appt(thabo, svc[1], at(7, 10)),
  ];
  const session_notes = [
    { id: id(), client_id: thabo.id, appointment_id: appointments[1].id, session_date: ymd(subDays(new Date(), 5)),
      subjective: 'Reports stiffness in R hand on waking, pain 4/10.', objective: 'Grip strength R 18kg / L 34kg. Reduced composite flexion.',
      assessment: 'Progressing as expected 6 weeks post-op.', plan: 'Tendon gliding HEP, review in 1 week.', goals: 'Return to keyboard work within 6 weeks.' },
  ];
  const invoices = [
    { id: id(), invoice_number: 'INV-0001', client_id: thabo.id, issue_date: ymd(subDays(new Date(), 5)), due_date: ymd(addDays(new Date(), 25)), status: 'issued', bill_to: 'medical_aid', amount_paid: 0 },
  ];
  const invoice_items = [
    { id: id(), invoice_id: invoices[0].id, appointment_id: appointments[1].id, service_date: ymd(subDays(new Date(), 5)), description: 'Initial assessment', tariff_code: '', icd10_codes: 'S62.6', quantity: 1, unit_price: 1200, position: 0 },
  ];
  return {
    practice_settings: {
      id: 1, practice_name: 'Mpho Lefophane Occupational Therapy', practitioner_name: 'Mpho Lefophane', qualification: 'B.OT',
      hpcsa_number: '', practice_number: '', vat_number: '',
      address: 'Intercare, The Tramshed, Cnr Francis Baard & Lilian Ngoyi, Pretoria, 0002',
      phone: '066 134 2941', email: 'mpholefophane@icloud.com',
      bank_name: '', bank_account_name: '', bank_account_number: '', bank_branch_code: '',
      invoice_prefix: 'INV-', next_invoice_number: 2, payment_terms_days: 30, invoice_footer: 'Thank you for choosing Mpho Lefophane Occupational Therapy.',
    },
    services: svc, clients, appointments, session_notes, invoices, invoice_items,
  };
}
