import { useState } from 'react';
import { db } from '../lib/db';
import { clean, isoDate } from '../lib/format';
import { CLIENT_STATUSES, PAYMENT_METHODS } from '../lib/constants';
import { binder, ErrorNote, Field, FormActions, Input, Select, Textarea } from './ui';

const EMPTY = { status: 'active', payment_method: 'private', consent_popia: false };

export default function ClientForm({ client, onSaved, onCancel }) {
  const [form, setForm] = useState(client ?? EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const bind = binder(form, setForm);

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const { id, created_at, updated_at, ...data } = form;
      if (data.consent_popia && !data.consent_date) data.consent_date = isoDate();
      const saved = id ? await db.update('clients', id, clean(data)) : await db.insert('clients', clean(data));
      onSaved(saved);
    } catch (err) {
      setError(err);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <Section title="Personal details">
        <Field label="First name *"><Input required {...bind('first_name')} /></Field>
        <Field label="Last name *"><Input required {...bind('last_name')} /></Field>
        <Field label="Preferred name"><Input {...bind('preferred_name')} /></Field>
        <Field label="Date of birth"><Input type="date" {...bind('date_of_birth')} /></Field>
        <Field label="ID / passport number"><Input {...bind('id_number')} /></Field>
        <Field label="Sex"><Input {...bind('sex')} /></Field>
        <Field label="Phone"><Input type="tel" {...bind('phone')} /></Field>
        <Field label="Email"><Input type="email" {...bind('email')} /></Field>
        <Field label="Address" className="sm:col-span-2"><Textarea rows={2} {...bind('address')} /></Field>
      </Section>

      <Section title="Parent / guardian (for minors)">
        <Field label="Name"><Input {...bind('guardian_name')} /></Field>
        <Field label="Relationship"><Input {...bind('guardian_relationship')} /></Field>
        <Field label="Phone"><Input type="tel" {...bind('guardian_phone')} /></Field>
        <Field label="Email"><Input type="email" {...bind('guardian_email')} /></Field>
        <Field label="School"><Input {...bind('school')} /></Field>
        <Field label="Grade"><Input {...bind('grade')} /></Field>
      </Section>

      <Section title="Clinical">
        <Field label="Referral source"><Input placeholder="e.g. Teacher, GP, self" {...bind('referral_source')} /></Field>
        <Field label="Referring practitioner"><Input {...bind('referring_practitioner')} /></Field>
        <Field label="Diagnosis / reason for referral" className="sm:col-span-2"><Textarea rows={2} {...bind('diagnosis')} /></Field>
        <Field label="ICD-10 codes" hint="Comma-separated, e.g. F82, R27.8"><Input {...bind('icd10_codes')} /></Field>
        <Field label="Status"><Select options={CLIENT_STATUSES} {...bind('status')} /></Field>
      </Section>

      <Section title="Billing">
        <Field label="Payment method"><Select options={PAYMENT_METHODS} {...bind('payment_method')} /></Field>
        {form.payment_method === 'medical_aid' && (
          <>
            <Field label="Scheme"><Input {...bind('medical_aid_scheme')} /></Field>
            <Field label="Plan / option"><Input {...bind('medical_aid_plan')} /></Field>
            <Field label="Membership number"><Input {...bind('medical_aid_number')} /></Field>
            <Field label="Main member name"><Input {...bind('main_member_name')} /></Field>
            <Field label="Main member ID number"><Input {...bind('main_member_id_number')} /></Field>
            <Field label="Dependant code"><Input {...bind('dependant_code')} /></Field>
          </>
        )}
      </Section>

      <Section title="Consent & notes">
        <label className="flex items-start gap-3 rounded-lg bg-cream-100 p-3 text-sm sm:col-span-2">
          <input type="checkbox" className="mt-0.5 h-4 w-4 accent-navy" {...bind('consent_popia', { type: 'checkbox' })} />
          <span>
            Client (or guardian) has given written consent for the processing of their personal and health information under POPIA.
            {form.consent_date && <span className="text-stone-500"> Recorded {form.consent_date}.</span>}
          </span>
        </label>
        <Field label="Admin notes" className="sm:col-span-2"><Textarea {...bind('notes')} /></Field>
      </Section>

      <ErrorNote error={error} />
      <FormActions onCancel={onCancel} saving={saving} submitLabel={form.id ? 'Save changes' : 'Add client'} />
    </form>
  );
}

function Section({ title, children }) {
  return (
    <fieldset>
      <legend className="mb-3 text-sm font-semibold text-coral-600">{title}</legend>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}
