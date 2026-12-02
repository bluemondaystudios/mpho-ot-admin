import { addDays } from 'date-fns';
import { db, saveInvoiceItems } from './db';
import { isoDate } from './format';

/** Completed appointments for a client that aren't on any (non-void) invoice yet. */
export async function unbilledAppointments(clientId) {
  const [appts, items, invoices] = await Promise.all([
    db.list('appointments', { filters: [['eq', 'client_id', clientId], ['eq', 'status', 'completed']], order: { column: 'starts_at' } }),
    db.list('invoice_items'),
    db.list('invoices', { filters: [['neq', 'status', 'void']] }),
  ]);
  const live = new Set(invoices.map((i) => i.id));
  const billed = new Set(items.filter((it) => live.has(it.invoice_id) && it.appointment_id).map((it) => it.appointment_id));
  return appts.filter((a) => !billed.has(a.id));
}

/** Create a draft invoice for a client, pre-filled with their unbilled completed sessions. */
export async function createDraftInvoice(clientId) {
  const [client, settings, services, appts] = await Promise.all([
    db.get('clients', clientId),
    db.getSettings(),
    db.list('services'),
    unbilledAppointments(clientId),
  ]);
  const svc = Object.fromEntries(services.map((s) => [s.id, s]));
  const today = new Date();
  const invoice = await db.insert('invoices', {
    invoice_number: await db.nextInvoiceNumber(),
    client_id: clientId,
    issue_date: isoDate(today),
    due_date: isoDate(addDays(today, settings.payment_terms_days ?? 30)),
    status: 'draft',
    bill_to: client.payment_method === 'medical_aid' ? 'medical_aid' : 'client',
    amount_paid: 0,
  });
  await saveInvoiceItems(
    invoice.id,
    appts.map((a) => ({
      appointment_id: a.id,
      service_date: isoDate(new Date(a.starts_at)),
      description: svc[a.service_id]?.name ?? 'Occupational therapy session',
      tariff_code: svc[a.service_id]?.tariff_code ?? null,
      icd10_codes: client.icd10_codes ?? null,
      quantity: 1,
      unit_price: svc[a.service_id]?.default_price ?? 0,
    })),
  );
  return invoice;
}
