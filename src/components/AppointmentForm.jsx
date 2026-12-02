import { useMemo, useState } from 'react';
import { db } from '../lib/db';
import { clean, fullName, toLocalInput } from '../lib/format';
import { APPOINTMENT_STATUSES, LOCATION_TYPES } from '../lib/constants';
import { useLookup } from '../hooks/useData';
import { Button, binder, ErrorNote, Field, FormActions, Input, Select, Textarea } from './ui';

/**
 * Create or edit an appointment. `appointment` may be a partial record
 * (e.g. { client_id } or { starts_at }) to prefill a new booking.
 */
export default function AppointmentForm({ appointment = {}, onSaved, onCancel }) {
  const clients = useLookup('clients');
  const services = useLookup('services');
  const startDefault = appointment.starts_at ?? nextHalfHour();
  const [form, setForm] = useState({
    status: 'scheduled',
    location_type: 'rooms',
    ...appointment,
    start_local: toLocalInput(startDefault),
    duration: appointment.ends_at
      ? Math.round((new Date(appointment.ends_at) - new Date(appointment.starts_at)) / 60000)
      : 60,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const bind = binder(form, setForm);

  const clientOptions = useMemo(
    () =>
      clients.list
        .filter((c) => c.status !== 'discharged' || c.id === form.client_id)
        .sort((a, b) => fullName(a).localeCompare(fullName(b)))
        .map((c) => ({ value: c.id, label: fullName(c) })),
    [clients.list, form.client_id],
  );
  const serviceOptions = services.list
    .filter((s) => s.active || s.id === form.service_id)
    .map((s) => ({ value: s.id, label: s.name }));

  function pickService(e) {
    const svc = services.map[e.target.value];
    setForm({ ...form, service_id: e.target.value, duration: svc?.default_duration_min ?? form.duration });
  }

  function pickLocation(e) {
    const type = e.target.value;
    const c = clients.map[form.client_id];
    const suggested = type === 'home' ? c?.address : type === 'school' ? c?.school : form.location_address;
    setForm({ ...form, location_type: type, location_address: suggested || form.location_address });
  }

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const start = new Date(form.start_local);
      const row = clean({
        client_id: form.client_id,
        service_id: form.service_id,
        starts_at: start.toISOString(),
        ends_at: new Date(start.getTime() + Number(form.duration) * 60000).toISOString(),
        location_type: form.location_type,
        location_address: form.location_address,
        status: form.status,
        notes: form.notes,
      });
      onSaved(form.id ? await db.update('appointments', form.id, row) : await db.insert('appointments', row));
    } catch (err) {
      setError(err);
      setSaving(false);
    }
  }

  async function remove() {
    if (!confirm('Delete this appointment? Consider marking it Cancelled instead to keep a record.')) return;
    await db.remove('appointments', form.id);
    onSaved(null);
  }

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <Field label="Client *" className="sm:col-span-2">
        <Select required placeholder="Select client…" options={clientOptions} {...bind('client_id')} />
      </Field>
      <Field label="Service">
        <Select placeholder="—" options={serviceOptions} value={form.service_id ?? ''} onChange={pickService} />
      </Field>
      <Field label="Status"><Select options={APPOINTMENT_STATUSES} {...bind('status')} /></Field>
      <Field label="Start *"><Input type="datetime-local" required {...bind('start_local')} /></Field>
      <Field label="Duration (minutes) *"><Input type="number" min={5} step={5} required {...bind('duration')} /></Field>
      <Field label="Location">
        <Select options={LOCATION_TYPES} value={form.location_type} onChange={pickLocation} />
      </Field>
      <Field label="Address / venue"><Input {...bind('location_address')} /></Field>
      <Field label="Notes" className="sm:col-span-2"><Textarea rows={2} {...bind('notes')} /></Field>
      <div className="sm:col-span-2">
        <ErrorNote error={error} />
        <FormActions onCancel={onCancel} saving={saving} submitLabel={form.id ? 'Save' : 'Book'}>
          {form.id && (
            <Button variant="danger" size="sm" onClick={remove}>
              Delete
            </Button>
          )}
        </FormActions>
      </div>
    </form>
  );
}

function nextHalfHour() {
  const d = new Date();
  d.setMinutes(d.getMinutes() < 30 ? 30 : 60, 0, 0);
  return d.toISOString();
}
