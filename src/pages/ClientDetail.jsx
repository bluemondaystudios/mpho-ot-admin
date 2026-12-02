import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { db } from '../lib/db';
import { createDraftInvoice } from '../lib/invoicing';
import { CLIENT_STATUSES, INVOICE_STATUSES, PAYMENT_METHODS, labelOf, toneOf } from '../lib/constants';
import { age, fmtDate, fullName, invoiceTotal, money } from '../lib/format';
import { useLoad, useLookup } from '../hooks/useData';
import AppointmentList from '../components/AppointmentList';
import AppointmentForm from '../components/AppointmentForm';
import ClientForm from '../components/ClientForm';
import NoteForm from '../components/NoteForm';
import { Badge, Button, Card, Empty, ErrorNote, Loading, Modal, PageHeader } from '../components/ui';

const TABS = ['Overview', 'Appointments', 'Notes', 'Invoices'];

export default function ClientDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const services = useLookup('services');
  const [tab, setTab] = useState('Overview');
  const [modal, setModal] = useState(null); // { kind, record }
  const [busy, setBusy] = useState(false);

  const { data, error, reload } = useLoad(async () => {
    const [client, appointments, notes, invoices, items] = await Promise.all([
      db.get('clients', id),
      db.list('appointments', { filters: [['eq', 'client_id', id]], order: { column: 'starts_at', ascending: false } }),
      db.list('session_notes', { filters: [['eq', 'client_id', id]], order: { column: 'session_date', ascending: false } }),
      db.list('invoices', { filters: [['eq', 'client_id', id]], order: { column: 'issue_date', ascending: false } }),
      db.list('invoice_items'),
    ]);
    return { client, appointments, notes, invoices, items };
  }, [id]);

  if (error) return <ErrorNote error={error} />;
  if (!data) return <Loading />;
  if (!data.client) return <Empty>Client not found.</Empty>;

  const { client: c, appointments, notes, invoices, items } = data;
  const now = new Date().toISOString();
  const upcoming = appointments.filter((a) => a.starts_at >= now).reverse();
  const past = appointments.filter((a) => a.starts_at < now);
  const close = () => setModal(null);
  const saved = () => {
    close();
    reload();
  };

  async function newInvoice() {
    setBusy(true);
    try {
      const inv = await createDraftInvoice(c.id);
      navigate(`/invoices/${inv.id}`);
    } finally {
      setBusy(false);
    }
  }

  async function removeClient() {
    if (invoices.length) return alert('This client has invoices, so they cannot be deleted. Mark them as Discharged instead.');
    if (!confirm(`Permanently delete ${fullName(c)} and all their appointments and notes? This cannot be undone.`)) return;
    await db.remove('clients', c.id);
    navigate('/clients');
  }

  return (
    <>
      <Link to="/clients" className="text-sm text-stone-500 hover:text-navy">← Clients</Link>
      <PageHeader
        title={`${c.first_name} ${c.last_name}`}
        subtitle={[
          c.preferred_name && `“${c.preferred_name}”`,
          c.date_of_birth && `${age(c.date_of_birth)} yrs (${fmtDate(c.date_of_birth)})`,
          labelOf(PAYMENT_METHODS, c.payment_method),
        ].filter(Boolean).join(' · ')}
        actions={
          <>
            <Badge tone={toneOf(CLIENT_STATUSES, c.status)}>{labelOf(CLIENT_STATUSES, c.status)}</Badge>
            <Button variant="secondary" onClick={() => setModal({ kind: 'client' })}>Edit</Button>
            <Button variant="secondary" onClick={() => setModal({ kind: 'note', record: null })}>+ Note</Button>
            <Button variant="secondary" onClick={newInvoice} disabled={busy}>+ Invoice</Button>
            <Button onClick={() => setModal({ kind: 'appt', record: { client_id: c.id } })}>+ Book</Button>
          </>
        }
      />
      {!c.consent_popia && (
        <p className="mb-4 rounded-lg bg-coral-50 px-4 py-3 text-sm text-coral-800">
          POPIA consent has not been recorded for this client. Edit the client once signed consent is on file.
        </p>
      )}

      <div className="mb-4 flex gap-1 overflow-x-auto border-b border-stone-200">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`whitespace-nowrap border-b-2 px-4 py-2 text-sm font-medium ${tab === t ? 'border-coral-500 text-navy' : 'border-transparent text-stone-500 hover:text-navy'}`}
          >
            {t}
            {t === 'Notes' && ` (${notes.length})`}
            {t === 'Appointments' && ` (${appointments.length})`}
          </button>
        ))}
      </div>

      {tab === 'Overview' && <Overview c={c} />}

      {tab === 'Appointments' && (
        <div className="space-y-6">
          <Card title="Upcoming">
            <AppointmentList appointments={upcoming} clients={{}} services={services.map} showClient={false} showDate onSelect={(a) => setModal({ kind: 'appt', record: a })} />
          </Card>
          <Card title="Past">
            <AppointmentList appointments={past} clients={{}} services={services.map} showClient={false} showDate onSelect={(a) => setModal({ kind: 'appt', record: a })} />
          </Card>
        </div>
      )}

      {tab === 'Notes' && (
        <div className="space-y-4">
          {!notes.length && <Card><Empty>No session notes yet.</Empty></Card>}
          {notes.map((n) => (
            <Card key={n.id} title={fmtDate(n.session_date)} action={<Button size="sm" variant="ghost" onClick={() => setModal({ kind: 'note', record: n })}>Edit</Button>}>
              <dl className="grid gap-4 p-5 text-sm sm:grid-cols-2">
                {[['S', 'subjective'], ['O', 'objective'], ['A', 'assessment'], ['P', 'plan'], ['Goals', 'goals']].map(
                  ([label, key]) =>
                    n[key] && (
                      <div key={key}>
                        <dt className="text-xs font-semibold uppercase tracking-wide text-coral-600">{label === 'Goals' ? label : `${label} — ${key}`}</dt>
                        <dd className="mt-1 whitespace-pre-wrap">{n[key]}</dd>
                      </div>
                    ),
                )}
              </dl>
            </Card>
          ))}
        </div>
      )}

      {tab === 'Invoices' && (
        <Card>
          {!invoices.length ? (
            <Empty>No invoices yet.</Empty>
          ) : (
            <ul className="divide-y divide-stone-100">
              {invoices.map((inv) => (
                <li key={inv.id}>
                  <Link to={`/invoices/${inv.id}`} className="flex items-center gap-4 px-5 py-3 hover:bg-cream-50">
                    <span className="font-medium text-navy">{inv.invoice_number}</span>
                    <span className="flex-1 text-sm text-stone-500">{fmtDate(inv.issue_date)}</span>
                    <span className="font-medium">{money(invoiceTotal(items.filter((it) => it.invoice_id === inv.id)))}</span>
                    <Badge tone={toneOf(INVOICE_STATUSES, inv.status)}>{labelOf(INVOICE_STATUSES, inv.status)}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      <div className="mt-10 text-right">
        <button onClick={removeClient} className="text-xs text-stone-400 hover:text-red-700">Delete client</button>
      </div>

      <Modal open={modal?.kind === 'client'} onClose={close} title="Edit client" wide>
        {modal?.kind === 'client' && <ClientForm client={c} onSaved={saved} onCancel={close} />}
      </Modal>
      <Modal open={modal?.kind === 'appt'} onClose={close} title={modal?.record?.id ? 'Appointment' : 'Book appointment'}>
        {modal?.kind === 'appt' && <AppointmentForm appointment={modal.record} onSaved={saved} onCancel={close} />}
      </Modal>
      <Modal open={modal?.kind === 'note'} onClose={close} title={modal?.record ? 'Edit session note' : 'New session note'} wide>
        {modal?.kind === 'note' && <NoteForm note={modal.record} clientId={c.id} appointments={past} onSaved={saved} onCancel={close} />}
      </Modal>
    </>
  );
}

function Overview({ c }) {
  const rows = (pairs) =>
    pairs.filter(([, v]) => v).map(([k, v]) => (
      <div key={k} className="grid grid-cols-3 gap-2 py-1.5 text-sm">
        <dt className="text-stone-500">{k}</dt>
        <dd className="col-span-2 whitespace-pre-wrap">{v}</dd>
      </div>
    ));
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Card title="Contact">
        <dl className="px-5 py-3">
          {rows([['Phone', c.phone], ['Email', c.email], ['Address', c.address], ['ID number', c.id_number], ['Sex', c.sex]])}
        </dl>
      </Card>
      {(c.guardian_name || c.school) && (
        <Card title="Guardian & school">
          <dl className="px-5 py-3">
            {rows([
              ['Guardian', c.guardian_name && `${c.guardian_name}${c.guardian_relationship ? ` (${c.guardian_relationship})` : ''}`],
              ['Phone', c.guardian_phone], ['Email', c.guardian_email], ['School', c.school], ['Grade', c.grade],
            ])}
          </dl>
        </Card>
      )}
      <Card title="Clinical">
        <dl className="px-5 py-3">
          {rows([['Diagnosis', c.diagnosis], ['ICD-10', c.icd10_codes], ['Referred by', [c.referral_source, c.referring_practitioner].filter(Boolean).join(' — ')]])}
        </dl>
      </Card>
      <Card title="Billing">
        <dl className="px-5 py-3">
          {rows([
            ['Method', labelOf(PAYMENT_METHODS, c.payment_method)],
            ['Scheme', [c.medical_aid_scheme, c.medical_aid_plan].filter(Boolean).join(' — ')],
            ['Member no.', c.medical_aid_number], ['Main member', c.main_member_name],
            ['Main member ID', c.main_member_id_number], ['Dependant', c.dependant_code],
          ])}
        </dl>
      </Card>
      {c.notes && (
        <Card title="Admin notes" className="lg:col-span-2">
          <p className="whitespace-pre-wrap px-5 py-3 text-sm">{c.notes}</p>
        </Card>
      )}
    </div>
  );
}
