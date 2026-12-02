import { useState } from 'react';
import { db } from '../lib/db';
import { clean, fmtDateTime, isoDate } from '../lib/format';
import { Button, binder, ErrorNote, Field, FormActions, Input, Select, Textarea } from './ui';

const SOAP = [
  ['subjective', 'Subjective', 'What the client / caregiver reports'],
  ['objective', 'Objective', 'Observations, measurements, assessment results'],
  ['assessment', 'Assessment', 'Clinical interpretation and progress'],
  ['plan', 'Plan', 'Next steps, home programme, recommendations'],
];

export default function NoteForm({ note, clientId, appointments = [], onSaved, onCancel }) {
  const [form, setForm] = useState(note ?? { client_id: clientId, session_date: isoDate() });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const bind = binder(form, setForm);

  function pickAppointment(e) {
    const a = appointments.find((x) => x.id === e.target.value);
    setForm({ ...form, appointment_id: e.target.value, session_date: a ? isoDate(new Date(a.starts_at)) : form.session_date });
  }

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const { id, created_at, updated_at, created_by, ...data } = form;
      onSaved(id ? await db.update('session_notes', id, clean(data)) : await db.insert('session_notes', clean(data)));
    } catch (err) {
      setError(err);
      setSaving(false);
    }
  }

  async function remove() {
    if (!confirm('Delete this session note permanently?')) return;
    await db.remove('session_notes', form.id);
    onSaved(null);
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Session date *"><Input type="date" required {...bind('session_date')} /></Field>
        <Field label="Linked appointment">
          <Select
            placeholder="—"
            value={form.appointment_id ?? ''}
            onChange={pickAppointment}
            options={appointments.map((a) => ({ value: a.id, label: fmtDateTime(a.starts_at) }))}
          />
        </Field>
      </div>
      {SOAP.map(([name, label, hint]) => (
        <Field key={name} label={label} hint={hint}>
          <Textarea rows={3} {...bind(name)} />
        </Field>
      ))}
      <Field label="Goals"><Textarea rows={2} {...bind('goals')} /></Field>
      <ErrorNote error={error} />
      <FormActions onCancel={onCancel} saving={saving}>
        {form.id && (
          <Button variant="danger" size="sm" onClick={remove}>
            Delete
          </Button>
        )}
      </FormActions>
    </form>
  );
}
