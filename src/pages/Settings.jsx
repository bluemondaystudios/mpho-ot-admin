import { useEffect, useState } from 'react';
import { db } from '../lib/db';
import { clean, money } from '../lib/format';
import { useList, useLoad } from '../hooks/useData';
import { Badge, Button, binder, Card, ErrorNote, Field, FormActions, Input, Loading, Modal, PageHeader, Textarea } from '../components/ui';

export default function Settings() {
  return (
    <>
      <PageHeader title="Settings" subtitle="Practice details appear on invoices. Services set default durations and prices." />
      <div className="space-y-6">
        <PracticeSettings />
        <ServicesCatalogue />
      </div>
    </>
  );
}

function PracticeSettings() {
  const { data, error } = useLoad(() => db.getSettings());
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);
  useEffect(() => data && setForm(data), [data]);
  if (error) return <ErrorNote error={error} />;
  if (!form) return <Card title="Practice details"><Loading /></Card>;
  const bind = binder(form, setForm);

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const { id, updated_at, ...rest } = form;
      setForm(await db.updateSettings(clean({ ...rest, next_invoice_number: Number(rest.next_invoice_number), payment_terms_days: Number(rest.payment_terms_days) })));
      setMsg('Saved.');
    } catch (err) {
      setMsg(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card title="Practice details">
      <form onSubmit={submit} className="grid gap-4 p-5 sm:grid-cols-2">
        <Field label="Practice name" className="sm:col-span-2"><Input required {...bind('practice_name')} /></Field>
        <Field label="Practitioner name"><Input {...bind('practitioner_name')} /></Field>
        <Field label="Qualification"><Input {...bind('qualification')} /></Field>
        <Field label="HPCSA registration no."><Input placeholder="OT 0000000" {...bind('hpcsa_number')} /></Field>
        <Field label="BHF practice no." hint="Required for medical aid claims"><Input {...bind('practice_number')} /></Field>
        <Field label="VAT no." hint="Leave blank if not VAT-registered"><Input {...bind('vat_number')} /></Field>
        <Field label="Phone"><Input {...bind('phone')} /></Field>
        <Field label="Email"><Input type="email" {...bind('email')} /></Field>
        <Field label="Address" className="sm:col-span-2"><Textarea rows={2} {...bind('address')} /></Field>

        <h3 className="pt-2 text-sm font-semibold text-coral-600 sm:col-span-2">Banking (printed on invoices)</h3>
        <Field label="Bank"><Input {...bind('bank_name')} /></Field>
        <Field label="Account name"><Input {...bind('bank_account_name')} /></Field>
        <Field label="Account number"><Input {...bind('bank_account_number')} /></Field>
        <Field label="Branch code"><Input {...bind('bank_branch_code')} /></Field>

        <h3 className="pt-2 text-sm font-semibold text-coral-600 sm:col-span-2">Invoicing</h3>
        <Field label="Invoice prefix"><Input {...bind('invoice_prefix')} /></Field>
        <Field label="Next invoice number" hint="Only change this to continue an existing sequence"><Input type="number" min={1} {...bind('next_invoice_number')} /></Field>
        <Field label="Payment terms (days)"><Input type="number" min={0} {...bind('payment_terms_days')} /></Field>
        <Field label="Invoice footer" className="sm:col-span-2"><Textarea rows={2} {...bind('invoice_footer')} /></Field>
        <div className="sm:col-span-2">
          <FormActions saving={saving} submitLabel="Save settings">
            {msg && <span className="text-sm text-stone-500">{msg}</span>}
          </FormActions>
        </div>
      </form>
    </Card>
  );
}

function ServicesCatalogue() {
  const { data, error, reload } = useList('services', { order: { column: 'name' } });
  const [editing, setEditing] = useState(null);
  const close = () => setEditing(null);
  return (
    <Card title="Services & tariffs" action={<Button size="sm" onClick={() => setEditing({ active: true, default_duration_min: 60, default_price: 0 })}>+ Service</Button>}>
      <ErrorNote error={error} />
      {!data ? (
        <Loading />
      ) : (
        <ul className="divide-y divide-stone-100">
          {data.map((s) => (
            <li key={s.id}>
              <button onClick={() => setEditing(s)} className="flex w-full items-center gap-4 px-5 py-3 text-left hover:bg-cream-50">
                <div className="flex-1">
                  <div className="font-medium">{s.name}</div>
                  <div className="text-xs text-stone-500">{s.tariff_code ? `Code ${s.tariff_code} · ` : ''}{s.default_duration_min} min</div>
                </div>
                {!s.active && <Badge>Inactive</Badge>}
                <div className="font-medium">{money(s.default_price)}</div>
              </button>
            </li>
          ))}
        </ul>
      )}
      <Modal open={!!editing} onClose={close} title={editing?.id ? 'Edit service' : 'New service'}>
        {editing && <ServiceForm service={editing} onDone={() => { close(); reload(); }} onCancel={close} />}
      </Modal>
    </Card>
  );
}

function ServiceForm({ service, onDone, onCancel }) {
  const [form, setForm] = useState(service);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const bind = binder(form, setForm);
  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const { id, created_at, updated_at, ...rest } = form;
      const row = clean({ ...rest, default_duration_min: Number(rest.default_duration_min), default_price: Number(rest.default_price) });
      id ? await db.update('services', id, row) : await db.insert('services', row);
      onDone();
    } catch (err) {
      setError(err);
      setSaving(false);
    }
  }
  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <Field label="Name *" className="sm:col-span-2"><Input required {...bind('name')} /></Field>
      <Field label="Tariff / procedure code"><Input {...bind('tariff_code')} /></Field>
      <Field label="Default duration (min)"><Input type="number" min={5} step={5} {...bind('default_duration_min')} /></Field>
      <Field label="Default price (R)"><Input type="number" min={0} step="0.01" {...bind('default_price')} /></Field>
      <label className="flex items-center gap-2 self-end pb-2 text-sm">
        <input type="checkbox" className="h-4 w-4 accent-navy" {...bind('active', { type: 'checkbox' })} /> Active (offered when booking)
      </label>
      <div className="sm:col-span-2">
        <ErrorNote error={error} />
        <FormActions onCancel={onCancel} saving={saving} />
      </div>
    </form>
  );
}
