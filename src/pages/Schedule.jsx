import { useState } from 'react';
import { addDays, addWeeks, endOfWeek, format, isSameDay, isToday, setHours, startOfWeek } from 'date-fns';
import { db } from '../lib/db';
import { APPOINTMENT_STATUSES, LOCATION_TYPES, labelOf } from '../lib/constants';
import { fmtTime, fullName } from '../lib/format';
import { useLoad, useLookup } from '../hooks/useData';
import AppointmentForm from '../components/AppointmentForm';
import { Button, ErrorNote, Modal, PageHeader } from '../components/ui';

const STATUS_STYLE = {
  scheduled: 'border-l-navy bg-navy-50',
  confirmed: 'border-l-teal-500 bg-teal-50',
  completed: 'border-l-stone-400 bg-stone-50 text-stone-600',
  cancelled: 'border-l-red-400 bg-red-50/50 text-stone-400 line-through',
  no_show: 'border-l-coral-500 bg-coral-50 text-stone-500',
};

export default function Schedule() {
  const [week, setWeek] = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }));
  const [editing, setEditing] = useState(null);
  const clients = useLookup('clients');
  const services = useLookup('services');

  const { data, error, reload } = useLoad(
    () =>
      db.list('appointments', {
        filters: [['gte', 'starts_at', week.toISOString()], ['lte', 'starts_at', endOfWeek(week, { weekStartsOn: 1 }).toISOString()]],
        order: { column: 'starts_at' },
      }),
    [week.getTime()],
  );

  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i));
  const close = () => setEditing(null);
  const saved = () => {
    close();
    reload();
  };

  return (
    <>
      <PageHeader
        title="Schedule"
        subtitle={`${format(week, 'd MMM')} – ${format(addDays(week, 6), 'd MMM yyyy')}`}
        actions={
          <>
            <Button variant="secondary" onClick={() => setWeek(addWeeks(week, -1))} aria-label="Previous week">←</Button>
            <Button variant="secondary" onClick={() => setWeek(startOfWeek(new Date(), { weekStartsOn: 1 }))}>This week</Button>
            <Button variant="secondary" onClick={() => setWeek(addWeeks(week, 1))} aria-label="Next week">→</Button>
            <Button onClick={() => setEditing({})}>+ Book</Button>
          </>
        }
      />
      <ErrorNote error={error} />

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-7">
        {days.map((day) => {
          const appts = (data ?? []).filter((a) => isSameDay(new Date(a.starts_at), day));
          return (
            <div key={day.toISOString()} className={`flex flex-col rounded-2xl border bg-white shadow-sm lg:min-h-[420px] ${isToday(day) ? 'border-coral-300' : 'border-stone-200'}`}>
              <div className={`flex items-baseline justify-between border-b px-3 py-2 ${isToday(day) ? 'border-coral-100 bg-coral-50' : 'border-stone-100'}`}>
                <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">{format(day, 'EEE')}</span>
                <span className={`display text-lg font-semibold ${isToday(day) ? 'text-coral-600' : 'text-navy'}`}>{format(day, 'd')}</span>
              </div>
              <div className="flex-1 space-y-2 p-2">
                {appts.map((a) => (
                  <button
                    key={a.id}
                    onClick={() => setEditing(a)}
                    className={`block w-full rounded-lg border-l-4 px-2 py-1.5 text-left text-xs transition hover:shadow ${STATUS_STYLE[a.status]}`}
                    title={labelOf(APPOINTMENT_STATUSES, a.status)}
                  >
                    <div className="font-semibold">{fmtTime(a.starts_at)}–{fmtTime(a.ends_at)}</div>
                    <div className="truncate font-medium">{fullName(clients.map[a.client_id])}</div>
                    <div className="truncate opacity-80">{services.map[a.service_id]?.name}</div>
                    <div className="truncate opacity-70">{labelOf(LOCATION_TYPES, a.location_type)}</div>
                  </button>
                ))}
                <button
                  onClick={() => setEditing({ starts_at: setHours(day, 9).toISOString() })}
                  className="block w-full rounded-lg border border-dashed border-stone-200 py-1 text-xs text-stone-400 hover:border-coral-300 hover:text-coral-600"
                >
                  + Add
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <Modal open={!!editing} onClose={close} title={editing?.id ? 'Appointment' : 'Book appointment'}>
        {editing && <AppointmentForm appointment={editing} onSaved={saved} onCancel={close} />}
      </Modal>
    </>
  );
}
