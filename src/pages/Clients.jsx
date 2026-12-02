import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CLIENT_STATUSES, labelOf, toneOf } from '../lib/constants';
import { age, fullName } from '../lib/format';
import { useList } from '../hooks/useData';
import ClientForm from '../components/ClientForm';
import { Badge, Button, Card, Empty, ErrorNote, Input, Loading, Modal, PageHeader, Select } from '../components/ui';

export default function Clients() {
  const navigate = useNavigate();
  const { data, error } = useList('clients', { order: { column: 'last_name' } });
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('active');
  const [adding, setAdding] = useState(false);

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (data ?? []).filter(
      (c) =>
        (!status || c.status === status) &&
        (!term ||
          [c.first_name, c.last_name, c.preferred_name, c.phone, c.email, c.guardian_name, c.medical_aid_number]
            .filter(Boolean)
            .some((v) => v.toLowerCase().includes(term))),
    );
  }, [data, q, status]);

  return (
    <>
      <PageHeader title="Clients" actions={<Button onClick={() => setAdding(true)}>+ New client</Button>} />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <Input placeholder="Search name, phone, email, guardian, medical aid no…" value={q} onChange={(e) => setQ(e.target.value)} />
        <Select className="sm:w-48" placeholder="All statuses" options={CLIENT_STATUSES} value={status} onChange={(e) => setStatus(e.target.value)} />
      </div>
      <ErrorNote error={error} />
      <Card>
        {!data ? (
          <Loading />
        ) : !rows.length ? (
          <Empty>No clients match.</Empty>
        ) : (
          <ul className="divide-y divide-stone-100">
            {rows.map((c) => (
              <li key={c.id}>
                <Link to={`/clients/${c.id}`} className="flex items-center gap-4 px-5 py-3 hover:bg-cream-50">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-navy-100 font-semibold text-navy">
                    {c.first_name[0]}
                    {c.last_name[0]}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-medium">
                      {fullName(c)}
                      {c.date_of_birth && <span className="ml-2 text-sm font-normal text-stone-500">{age(c.date_of_birth)} yrs</span>}
                    </div>
                    <div className="truncate text-sm text-stone-500">{c.diagnosis || c.referral_source || '—'}</div>
                  </div>
                  <div className="hidden text-right text-sm text-stone-500 sm:block">{c.phone || c.guardian_phone}</div>
                  <Badge tone={toneOf(CLIENT_STATUSES, c.status)}>{labelOf(CLIENT_STATUSES, c.status)}</Badge>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Modal open={adding} onClose={() => setAdding(false)} title="New client" wide>
        <ClientForm onSaved={(c) => navigate(`/clients/${c.id}`)} onCancel={() => setAdding(false)} />
      </Modal>
    </>
  );
}
