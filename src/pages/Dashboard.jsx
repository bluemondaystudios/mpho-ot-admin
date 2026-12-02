import { useState } from 'react';
import { Link } from 'react-router-dom';
import { addDays, endOfDay, format, startOfDay } from 'date-fns';
import { db } from '../lib/db';
import { invoiceTotal, money } from '../lib/format';
import { useLoad, useLookup } from '../hooks/useData';
import AppointmentList from '../components/AppointmentList';
import AppointmentForm from '../components/AppointmentForm';
import { Button, Card, ErrorNote, Loading, Modal, PageHeader } from '../components/ui';

export default function Dashboard() {
  const clients = useLookup('clients');
  const services = useLookup('services');
  const [editing, setEditing] = useState(null);

  const { data, error, reload } = useLoad(async () => {
    const now = new Date();
    const [today, week, overdue, invoices, items] = await Promise.all([
      db.list('appointments', { filters: [['gte', 'starts_at', startOfDay(now).toISOString()], ['lte', 'starts_at', endOfDay(now).toISOString()]], order: { column: 'starts_at' } }),
      db.list('appointments', { filters: [['gt', 'starts_at', endOfDay(now).toISOString()], ['lte', 'starts_at', endOfDay(addDays(now, 7)).toISOString()]], order: { column: 'starts_at' } }),
      db.list('appointments', { filters: [['lt', 'ends_at', startOfDay(now).toISOString()], ['in', 'status', ['scheduled', 'confirmed']]], order: { column: 'starts_at' } }),
      db.list('invoices', { filters: [['eq', 'status', 'issued']] }),
      db.list('invoice_items'),
    ]);
    const outstanding = invoices.reduce(
      (sum, inv) => sum + invoiceTotal(items.filter((it) => it.invoice_id === inv.id)) - Number(inv.amount_paid || 0),
      0,
    );
    return { today, week, overdue, outstanding, issuedCount: invoices.length };
  });

  const waitlist = clients.list.filter((c) => c.status === 'waitlist').length;
  const active = clients.list.filter((c) => c.status === 'active').length;
  const close = () => setEditing(null);
  const saved = () => {
    close();
    reload();
  };

  return (
    <>
      <PageHeader
        title={greeting()}
        subtitle={format(new Date(), 'EEEE d MMMM yyyy')}
        actions={<Button onClick={() => setEditing({})}>+ Book appointment</Button>}
      />
      <ErrorNote error={error} />
      {!data ? (
        <Loading />
      ) : (
        <>
          <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Today" value={data.today.filter((a) => a.status !== 'cancelled').length} note="appointments" />
            <Stat label="Next 7 days" value={data.week.filter((a) => a.status !== 'cancelled').length} note="appointments" />
            <Stat label="Active clients" value={active} note={`${waitlist} on waitlist`} to="/clients" />
            <Stat label="Outstanding" value={money(data.outstanding)} note={`${data.issuedCount} unpaid invoices`} to="/invoices" />
          </div>

          {data.overdue.length > 0 && (
            <Card className="mb-6 border-coral-200" title={`Needs updating (${data.overdue.length})`}>
              <p className="px-5 pt-3 text-sm text-stone-500">Past appointments still marked scheduled — mark them completed, cancelled or no-show.</p>
              <AppointmentList appointments={data.overdue} clients={clients.map} services={services.map} onSelect={setEditing} showDate />
            </Card>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card title="Today" action={<Link to="/schedule" className="text-sm text-coral-600 hover:underline">Schedule →</Link>}>
              <AppointmentList appointments={data.today} clients={clients.map} services={services.map} onSelect={setEditing} empty="Nothing booked today." />
            </Card>
            <Card title="Coming up">
              <AppointmentList appointments={data.week} clients={clients.map} services={services.map} onSelect={setEditing} showDate empty="Nothing booked for the next 7 days." />
            </Card>
          </div>
        </>
      )}

      <Modal open={!!editing} onClose={close} title={editing?.id ? 'Appointment' : 'Book appointment'}>
        {editing && <AppointmentForm appointment={editing} onSaved={saved} onCancel={close} />}
      </Modal>
    </>
  );
}

function Stat({ label, value, note, to }) {
  const body = (
    <div className="h-full rounded-2xl border border-stone-200 bg-white p-4 shadow-sm transition-colors hover:border-coral-200">
      <div className="text-xs font-semibold uppercase tracking-wide text-stone-500">{label}</div>
      <div className="display mt-1 text-2xl font-semibold text-navy">{value}</div>
      <div className="text-xs text-stone-500">{note}</div>
    </div>
  );
  return to ? <Link to={to}>{body}</Link> : body;
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}
