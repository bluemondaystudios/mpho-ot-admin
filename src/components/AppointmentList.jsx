import { APPOINTMENT_STATUSES, LOCATION_TYPES, labelOf, toneOf } from '../lib/constants';
import { fmtDate, fmtTime, fullName } from '../lib/format';
import { Badge, Empty } from './ui';

export default function AppointmentList({ appointments, clients, services, onSelect, showDate, showClient = true, empty = 'No appointments.' }) {
  if (!appointments.length) return <Empty>{empty}</Empty>;
  return (
    <ul className="divide-y divide-stone-100">
      {appointments.map((a) => {
        const cancelled = a.status === 'cancelled' || a.status === 'no_show';
        return (
          <li key={a.id}>
            <button onClick={() => onSelect(a)} className="flex w-full items-start gap-4 px-5 py-3 text-left hover:bg-cream-50">
              <div className="w-20 shrink-0 text-sm">
                {showDate && <div className="text-xs text-stone-500">{fmtDate(a.starts_at)}</div>}
                <div className="font-semibold text-navy">{fmtTime(a.starts_at)}</div>
                <div className="text-xs text-stone-400">{fmtTime(a.ends_at)}</div>
              </div>
              <div className={`min-w-0 flex-1 ${cancelled ? 'opacity-60 line-through' : ''}`}>
                {showClient && <div className="font-medium">{fullName(clients[a.client_id])}</div>}
                <div className="text-sm text-stone-600">{services[a.service_id]?.name ?? 'Session'}</div>
                <div className="truncate text-xs text-stone-500">
                  {labelOf(LOCATION_TYPES, a.location_type)}
                  {a.location_address && ` · ${a.location_address}`}
                </div>
              </div>
              <Badge tone={toneOf(APPOINTMENT_STATUSES, a.status)}>{labelOf(APPOINTMENT_STATUSES, a.status)}</Badge>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
