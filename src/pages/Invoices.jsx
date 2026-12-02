import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { db } from '../lib/db';
import { createDraftInvoice } from '../lib/invoicing';
import { INVOICE_STATUSES, labelOf, toneOf } from '../lib/constants';
import { fmtDate, fullName, invoiceTotal, isoDate, money } from '../lib/format';
import { useLoad, useLookup } from '../hooks/useData';
import { Badge, Button, Card, Empty, ErrorNote, Field, Loading, Modal, PageHeader, Select } from '../components/ui';

export default function Invoices() {
  const navigate = useNavigate();
  const clients = useLookup('clients');
  const [status, setStatus] = useState('');
  const [picking, setPicking] = useState(false);
  const [clientId, setClientId] = useState('');

  const { data, error } = useLoad(async () => {
    const [invoices, items] = await Promise.all([
      db.list('invoices', { order: { column: 'invoice_number', ascending: false } }),
      db.list('invoice_items'),
    ]);
    return invoices.map((inv) => ({ ...inv, total: invoiceTotal(items.filter((it) => it.invoice_id === inv.id)) }));
  });

  const rows = useMemo(() => (data ?? []).filter((i) => !status || i.status === status), [data, status]);
  const today = isoDate();
  const totals = useMemo(() => {
    const issued = (data ?? []).filter((i) => i.status === 'issued');
    const balance = (i) => i.total - Number(i.amount_paid || 0);
    return {
      outstanding: issued.reduce((s, i) => s + balance(i), 0),
      overdue: issued.filter((i) => i.due_date && i.due_date < today).reduce((s, i) => s + balance(i), 0),
      drafts: (data ?? []).filter((i) => i.status === 'draft').length,
    };
  }, [data, today]);

  async function create(e) {
    e.preventDefault();
    const inv = await createDraftInvoice(clientId);
    navigate(`/invoices/${inv.id}`);
  }

  return (
    <>
      <PageHeader title="Invoices" actions={<Button onClick={() => setPicking(true)}>+ New invoice</Button>} />
      <div className="mb-6 grid grid-cols-3 gap-3">
        <Summary label="Outstanding" value={money(totals.outstanding)} />
        <Summary label="Overdue" value={money(totals.overdue)} warn={totals.overdue > 0} />
        <Summary label="Drafts" value={totals.drafts} />
      </div>
      <div className="mb-4 flex justify-end">
        <Select className="sm:w-48" placeholder="All statuses" options={INVOICE_STATUSES} value={status} onChange={(e) => setStatus(e.target.value)} />
      </div>
      <ErrorNote error={error} />
      <Card>
        {!data ? (
          <Loading />
        ) : !rows.length ? (
          <Empty>No invoices.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wide text-stone-500">
                <tr className="border-b border-stone-100">
                  <th className="px-5 py-2 font-semibold">Number</th>
                  <th className="px-3 py-2 font-semibold">Client</th>
                  <th className="px-3 py-2 font-semibold">Issued</th>
                  <th className="px-3 py-2 font-semibold">Due</th>
                  <th className="px-3 py-2 text-right font-semibold">Total</th>
                  <th className="px-5 py-2 text-right font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {rows.map((inv) => {
                  const overdue = inv.status === 'issued' && inv.due_date && inv.due_date < today;
                  return (
                    <tr key={inv.id} onClick={() => navigate(`/invoices/${inv.id}`)} className="cursor-pointer hover:bg-cream-50">
                      <td className="px-5 py-3 font-medium text-navy"><Link to={`/invoices/${inv.id}`}>{inv.invoice_number}</Link></td>
                      <td className="px-3 py-3">{fullName(clients.map[inv.client_id])}</td>
                      <td className="px-3 py-3 text-stone-500">{fmtDate(inv.issue_date)}</td>
                      <td className={`px-3 py-3 ${overdue ? 'font-medium text-red-700' : 'text-stone-500'}`}>{fmtDate(inv.due_date)}</td>
                      <td className="px-3 py-3 text-right font-medium">{money(inv.total)}</td>
                      <td className="px-5 py-3 text-right">
                        <Badge tone={overdue ? 'red' : toneOf(INVOICE_STATUSES, inv.status)}>{overdue ? 'Overdue' : labelOf(INVOICE_STATUSES, inv.status)}</Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal open={picking} onClose={() => setPicking(false)} title="New invoice">
        <form onSubmit={create} className="space-y-4">
          <Field label="Client" hint="Completed sessions that haven't been invoiced yet are added automatically.">
            <Select
              required
              placeholder="Select client…"
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              options={[...clients.list].sort((a, b) => fullName(a).localeCompare(fullName(b))).map((c) => ({ value: c.id, label: fullName(c) }))}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setPicking(false)}>Cancel</Button>
            <Button type="submit">Create draft</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}

function Summary({ label, value, warn }) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
      <div className="text-xs font-semibold uppercase tracking-wide text-stone-500">{label}</div>
      <div className={`display mt-1 text-xl font-semibold sm:text-2xl ${warn ? 'text-red-700' : 'text-navy'}`}>{value}</div>
    </div>
  );
}
