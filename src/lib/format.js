import { format, parseISO, differenceInYears } from 'date-fns';

const zar = new Intl.NumberFormat('en-ZA', { style: 'currency', currency: 'ZAR' });

export const money = (n) => zar.format(Number(n) || 0);
const asDate = (d) => (typeof d === 'string' ? parseISO(d) : d);
export const fmtDate = (d) => (d ? format(asDate(d), 'd MMM yyyy') : '—');
export const fmtTime = (d) => (d ? format(asDate(d), 'HH:mm') : '');
export const fmtDateTime = (d) => (d ? format(asDate(d), 'EEE d MMM, HH:mm') : '—');
export const isoDate = (d = new Date()) => format(d, 'yyyy-MM-dd');
/** Value for <input type="datetime-local"> in local time. */
export const toLocalInput = (d) => format(asDate(d), "yyyy-MM-dd'T'HH:mm");

export const fullName = (c) => (c ? `${c.preferred_name || c.first_name} ${c.last_name}` : 'Unknown client');
export const age = (dob) => (dob ? differenceInYears(new Date(), parseISO(dob)) : null);

export const itemTotal = (it) => (Number(it.quantity) || 0) * (Number(it.unit_price) || 0);
export const invoiceTotal = (items) => items.reduce((sum, it) => sum + itemTotal(it), 0);

/** Empty form strings → null so Postgres date/numeric columns accept them. */
export const clean = (obj) => Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, v === '' ? null : v]));
