import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { db, saveInvoiceItems } from '../lib/db';
import { unbilledAppointments } from '../lib/invoicing';
import { INVOICE_STATUSES, labelOf, toneOf } from '../lib/constants';
import { clean, fmtDate, fullName, invoiceTotal, isoDate, itemTotal, money } from '../lib/format';
import { useLoad, useLookup } from '../hooks/useData';
import { Badge, Button, Empty, ErrorNote, Field, Input, Loading, Modal, Select } from '../components/ui';

export default function InvoiceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const services = useLookup('services');
  const { data, error, reload } = useLoad(async () => {
    const invoice = await db.get('invoices', id);
    if (!invoice) return { invoice: null };
    const [client, items, settings, unbilled] = await Promise.all([
      db.get('clients', invoice.client_id),
      db.list('invoice_items', { filters: [['eq', 'invoice_id', id]], order: { column: 'position' } }),
      db.getSettings(),
      invoice.status === 'draft' ? unbilledAppointments(invoice.client_id) : [],
    ]);
    return { invoice, client, items, settings, unbilled };
  }, [id]);

  const [inv, setInv] = useState(null);
  const [items, setItems] = useState([]);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    if (data?.invoice) {
      setInv(data.invoice);
      setItems(data.items);
      setDirty(false);
    }
  }, [data]);

  if (error) return <ErrorNote error={error} />;
  if (!data) return <Loading />;
  if (!data.invoice) return <Empty>Invoice not found.</Empty>;
  if (!inv) return <Loading />;

  const { client: c, settings: s, unbilled } = data;
  const editable = inv.status === 'draft';
  const total = invoiceTotal(items);
  const balance = total - Number(inv.amount_paid || 0);
  const onInvoice = new Set(items.map((it) => it.appointment_id).filter(Boolean));
  const addable = unbilled.filter((a) => !onInvoice.has(a.id));

  const patchInv = (p) => {
    setInv({ ...inv, ...p });
    setDirty(true);
  };
  const patchItem = (i, p) => {
    setItems(items.map((it, j) => (j === i ? { ...it, ...p } : it)));
    setDirty(true);
  };
  const addItem = (it) => {
    setItems([...items, { quantity: 1, unit_price: 0, description: '', service_date: isoDate(), icd10_codes: c?.icd10_codes ?? '', ...it }]);
    setDirty(true);
  };

  async function save(extra = {}) {
    setSaving(true);
    setSaveError(null);
    try {
      const { id: _id, created_at, updated_at, ...rest } = { ...inv, ...extra };
      await db.update('invoices', inv.id, clean(rest));
      if (editable) await saveInvoiceItems(inv.id, items.map((it) => clean({ ...it, quantity: Number(it.quantity), unit_price: Number(it.unit_price) })));
      reload();
    } catch (err) {
      setSaveError(err);
    } finally {
      setSaving(false);
    }
  }

  async function issue() {
    if (!items.length) return alert('Add at least one line item first.');
    await save({ status: 'issued', issue_date: inv.issue_date || isoDate() });
  }

  async function voidInvoice() {
    if (!confirm(`Void ${inv.invoice_number}? It stays on record but no longer counts as owed.`)) return;
    await save({ status: 'void' });
  }

  async function deleteDraft() {
    if (!confirm('Delete this draft invoice?')) return;
    await db.remove('invoices', inv.id);
    navigate('/invoices');
  }

  return (
    <>
      <div className="no-print mb-4 flex flex-wrap items-center gap-2">
        <Link to="/invoices" className="mr-auto text-sm text-stone-500 hover:text-navy">← Invoices</Link>
        <Badge tone={toneOf(INVOICE_STATUSES, inv.status)}>{labelOf(INVOICE_STATUSES, inv.status)}</Badge>
        {editable && (
          <>
            <Button variant="danger" size="sm" onClick={deleteDraft}>Delete draft</Button>
            <Button variant="secondary" size="sm" onClick={() => save()} disabled={!dirty || saving}>{saving ? 'Saving…' : 'Save draft'}</Button>
            <Button size="sm" onClick={issue} disabled={saving}>Issue invoice</Button>
          </>
        )}
        {inv.status === 'issued' && (
          <>
            <Button variant="danger" size="sm" onClick={voidInvoice}>Void</Button>
            <Button variant="accent" size="sm" onClick={() => setPaying(true)}>Record payment</Button>
          </>
        )}
        {inv.status === 'paid' && <Button variant="secondary" size="sm" onClick={() => save({ status: 'issued', paid_at: null, amount_paid: 0 })}>Mark unpaid</Button>}
        <Button variant="secondary" size="sm" onClick={() => window.print()}>Print / PDF</Button>
      </div>
      <ErrorNote error={saveError} />
      {editable && (
        <p className="no-print mb-4 text-xs text-stone-500">Draft invoices can be edited. Once issued, line items are locked — void and re-create to correct an issued invoice.</p>
      )}

      <article className="print-area rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-10">
        <header className="flex flex-wrap justify-between gap-6 border-b border-stone-200 pb-6">
          <div className="flex gap-4">
            <img src="/logo.jpg" alt="" className="h-16 w-16 rounded-full object-cover" />
            <div className="text-sm">
              <div className="display text-lg font-semibold text-navy">{s.practice_name}</div>
              <div>{[s.practitioner_name, s.qualification].filter(Boolean).join(', ')}</div>
              {s.hpcsa_number && <div>HPCSA: {s.hpcsa_number}</div>}
              {s.practice_number && <div>Practice no: {s.practice_number}</div>}
              {s.vat_number && <div>VAT no: {s.vat_number}</div>}
              <div className="whitespace-pre-line text-stone-500">{s.address}</div>
              <div className="text-stone-500">{[s.phone, s.email].filter(Boolean).join(' · ')}</div>
            </div>
          </div>
          <div className="text-right text-sm">
            <div className="display text-2xl font-semibold uppercase tracking-wide text-coral-600">{s.vat_number ? 'Tax invoice' : 'Invoice'}</div>
            <div className="mt-1 font-semibold">{inv.invoice_number}</div>
            <DateRow label="Date" value={inv.issue_date} editable={editable} onChange={(v) => patchInv({ issue_date: v })} />
            <DateRow label="Due" value={inv.due_date} editable={editable} onChange={(v) => patchInv({ due_date: v })} />
          </div>
        </header>

        <section className="grid gap-6 border-b border-stone-200 py-6 text-sm sm:grid-cols-2">
          <div>
            <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-stone-500">Patient</div>
            <div className="font-medium">{c ? `${c.first_name} ${c.last_name}` : '—'}</div>
            {c?.date_of_birth && <div>DOB: {fmtDate(c.date_of_birth)}</div>}
            {c?.id_number && <div>ID: {c.id_number}</div>}
            {c?.guardian_name && <div>Guardian: {c.guardian_name}</div>}
            <div className="whitespace-pre-line text-stone-500">{c?.address}</div>
          </div>
          <div>
            <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-stone-500">
              Bill to
              {editable && (
                <select className="no-print rounded border border-stone-200 text-xs normal-case" value={inv.bill_to} onChange={(e) => patchInv({ bill_to: e.target.value })}>
                  <option value="client">Client</option>
                  <option value="medical_aid">Medical aid</option>
                </select>
              )}
            </div>
            {inv.bill_to === 'medical_aid' ? (
              <>
                <div className="font-medium">{c?.medical_aid_scheme || 'Medical aid'} {c?.medical_aid_plan && `— ${c.medical_aid_plan}`}</div>
                <div>Member no: {c?.medical_aid_number || '—'}</div>
                <div>Main member: {c?.main_member_name || '—'}{c?.dependant_code && ` (dep. ${c.dependant_code})`}</div>
                {c?.main_member_id_number && <div>Main member ID: {c.main_member_id_number}</div>}
              </>
            ) : (
              <>
                <div className="font-medium">{c?.guardian_name || fullName(c)}</div>
                <div className="text-stone-500">{[c?.guardian_phone || c?.phone, c?.guardian_email || c?.email].filter(Boolean).join(' · ')}</div>
              </>
            )}
          </div>
        </section>

        <div className="overflow-x-auto py-4">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-stone-500">
              <tr className="border-b border-stone-200">
                <th className="py-2 pr-2 font-semibold">Date</th>
                <th className="px-2 py-2 font-semibold">Description</th>
                <th className="px-2 py-2 font-semibold">Tariff</th>
                <th className="px-2 py-2 font-semibold">ICD-10</th>
                <th className="px-2 py-2 text-right font-semibold">Qty</th>
                <th className="px-2 py-2 text-right font-semibold">Unit</th>
                <th className="py-2 pl-2 text-right font-semibold">Amount</th>
                {editable && <th className="no-print" />}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 align-top">
              {items.map((it, i) =>
                editable ? (
                  <tr key={i}>
                    <td className="py-2 pr-2"><Input type="date" className="min-w-[130px] px-2 py-1" value={it.service_date ?? ''} onChange={(e) => patchItem(i, { service_date: e.target.value })} /></td>
                    <td className="px-2 py-2"><Input className="min-w-[180px] px-2 py-1" value={it.description} onChange={(e) => patchItem(i, { description: e.target.value })} /></td>
                    <td className="px-2 py-2"><Input className="w-20 px-2 py-1" value={it.tariff_code ?? ''} onChange={(e) => patchItem(i, { tariff_code: e.target.value })} /></td>
                    <td className="px-2 py-2"><Input className="w-24 px-2 py-1" value={it.icd10_codes ?? ''} onChange={(e) => patchItem(i, { icd10_codes: e.target.value })} /></td>
                    <td className="px-2 py-2"><Input type="number" step="0.25" className="w-16 px-2 py-1 text-right" value={it.quantity} onChange={(e) => patchItem(i, { quantity: e.target.value })} /></td>
                    <td className="px-2 py-2"><Input type="number" step="0.01" className="w-24 px-2 py-1 text-right" value={it.unit_price} onChange={(e) => patchItem(i, { unit_price: e.target.value })} /></td>
                    <td className="py-2 pl-2 pt-3.5 text-right font-medium">{money(itemTotal(it))}</td>
                    <td className="no-print py-2 pl-2 pt-3">
                      <button onClick={() => { setItems(items.filter((_, j) => j !== i)); setDirty(true); }} className="text-stone-400 hover:text-red-700" aria-label="Remove line">✕</button>
                    </td>
                  </tr>
                ) : (
                  <tr key={i}>
                    <td className="py-2 pr-2 whitespace-nowrap">{fmtDate(it.service_date)}</td>
                    <td className="px-2 py-2">{it.description}</td>
                    <td className="px-2 py-2">{it.tariff_code}</td>
                    <td className="px-2 py-2">{it.icd10_codes}</td>
                    <td className="px-2 py-2 text-right">{Number(it.quantity)}</td>
                    <td className="px-2 py-2 text-right">{money(it.unit_price)}</td>
                    <td className="py-2 pl-2 text-right font-medium">{money(itemTotal(it))}</td>
                  </tr>
                ),
              )}
              {!items.length && (
                <tr><td colSpan={8} className="py-6 text-center text-stone-400">No line items.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {editable && (
          <div className="no-print mb-4 flex flex-wrap gap-2">
            <Select
              className="sm:w-72"
              placeholder="+ Add service…"
              value=""
              onChange={(e) => {
                const sv = services.map[e.target.value];
                if (sv) addItem({ description: sv.name, tariff_code: sv.tariff_code, unit_price: sv.default_price });
              }}
              options={services.list.filter((sv) => sv.active).map((sv) => ({ value: sv.id, label: sv.name }))}
            />
            {addable.length > 0 && (
              <Select
                className="sm:w-72"
                placeholder={`+ Add unbilled session (${addable.length})…`}
                value=""
                onChange={(e) => {
                  const a = addable.find((x) => x.id === e.target.value);
                  const sv = services.map[a?.service_id];
                  if (a) addItem({ appointment_id: a.id, service_date: isoDate(new Date(a.starts_at)), description: sv?.name ?? 'Therapy session', tariff_code: sv?.tariff_code, unit_price: sv?.default_price ?? 0 });
                }}
                options={addable.map((a) => ({ value: a.id, label: `${fmtDate(a.starts_at)} — ${services.map[a.service_id]?.name ?? 'Session'}` }))}
              />
            )}
            <Button variant="ghost" size="sm" onClick={() => addItem({})}>+ Blank line</Button>
          </div>
        )}

        <div className="ml-auto w-full max-w-xs space-y-1 border-t border-stone-200 pt-4 text-sm">
          <Row label="Total" value={money(total)} strong />
          {Number(inv.amount_paid) > 0 && <Row label={`Paid${inv.paid_at ? ` ${fmtDate(inv.paid_at)}` : ''}`} value={`− ${money(inv.amount_paid)}`} />}
          {inv.status !== 'void' && <Row label="Balance due" value={money(balance)} strong />}
        </div>

        <footer className="mt-8 grid gap-6 border-t border-stone-200 pt-6 text-sm sm:grid-cols-2">
          {s.bank_account_number && (
            <div>
              <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-stone-500">Banking details</div>
              <div>{s.bank_name}</div>
              <div>Account name: {s.bank_account_name}</div>
              <div>Account no: {s.bank_account_number}</div>
              {s.bank_branch_code && <div>Branch code: {s.bank_branch_code}</div>}
              <div>Reference: {inv.invoice_number}</div>
            </div>
          )}
          <div>
            {editable ? (
              <Field label="Invoice note" className="no-print">
                <textarea rows={3} className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" value={inv.notes ?? ''} onChange={(e) => patchInv({ notes: e.target.value })} />
              </Field>
            ) : (
              inv.notes && <p className="whitespace-pre-wrap">{inv.notes}</p>
            )}
            {s.invoice_footer && <p className="mt-3 text-stone-500">{s.invoice_footer}</p>}
          </div>
        </footer>
      </article>

      <PaymentModal open={paying} onClose={() => setPaying(false)} balance={balance}
        onSave={async (amount, date) => {
          setPaying(false);
          const paid = Number(inv.amount_paid || 0) + amount;
          await save({ amount_paid: paid, paid_at: date, status: paid >= total - 0.005 ? 'paid' : 'issued' });
        }}
      />
    </>
  );
}

function PaymentModal({ open, onClose, balance, onSave }) {
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(isoDate());
  useEffect(() => {
    if (open) setAmount(balance.toFixed(2));
  }, [open, balance]);
  return (
    <Modal open={open} onClose={onClose} title="Record payment">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave(Number(amount), date);
        }}
        className="space-y-4"
      >
        <Field label="Amount received (R)" hint={`Balance due: ${money(balance)}. A part-payment leaves the invoice issued.`}>
          <Input type="number" step="0.01" min="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>
        <Field label="Date received"><Input type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit">Save payment</Button>
        </div>
      </form>
    </Modal>
  );
}

function DateRow({ label, value, editable, onChange }) {
  return (
    <div className="mt-1 flex items-center justify-end gap-2 text-stone-600">
      <span>{label}:</span>
      {editable ? (
        <input type="date" className="no-print rounded border border-stone-200 px-1 text-sm" value={value ?? ''} onChange={(e) => onChange(e.target.value)} />
      ) : null}
      <span className={editable ? 'hidden print:inline' : ''}>{fmtDate(value)}</span>
    </div>
  );
}

const Row = ({ label, value, strong }) => (
  <div className={`flex justify-between ${strong ? 'font-semibold text-navy' : 'text-stone-600'}`}>
    <span>{label}</span>
    <span>{value}</span>
  </div>
);
