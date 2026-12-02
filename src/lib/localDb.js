import { buildSeed } from './seed';

const KEY = 'mpho-ot-admin-demo-v1';

function load() {
  const raw = localStorage.getItem(KEY);
  if (raw) return JSON.parse(raw);
  const seed = buildSeed();
  localStorage.setItem(KEY, JSON.stringify(seed));
  return seed;
}

let state = null;
const s = () => (state ??= load());
const persist = () => localStorage.setItem(KEY, JSON.stringify(state));
const now = () => new Date().toISOString();
const delay = (v) => new Promise((r) => setTimeout(() => r(structuredClone(v)), 60));

const tests = {
  eq: (a, b) => a === b,
  neq: (a, b) => a !== b,
  gte: (a, b) => a >= b,
  gt: (a, b) => a > b,
  lte: (a, b) => a <= b,
  lt: (a, b) => a < b,
  in: (a, b) => b.includes(a),
};

export function resetDemoData() {
  localStorage.removeItem(KEY);
  state = null;
}

export const localDb = {
  async list(table, { filters = [], order } = {}) {
    let rows = s()[table] ?? [];
    for (const [op, col, val] of filters) rows = rows.filter((r) => tests[op](r[col], val));
    if (order) {
      const dir = order.ascending === false ? -1 : 1;
      rows = [...rows].sort((a, b) => (a[order.column] > b[order.column] ? dir : a[order.column] < b[order.column] ? -dir : 0));
    }
    return delay(rows);
  },
  async get(table, id) {
    return delay((s()[table] ?? []).find((r) => r.id === id) ?? null);
  },
  async insert(table, row) {
    const rec = { id: crypto.randomUUID(), created_at: now(), updated_at: now(), ...row };
    (s()[table] ??= []).push(rec);
    persist();
    return delay(rec);
  },
  async insertMany(table, rows) {
    const out = [];
    for (const r of rows) out.push(await this.insert(table, r));
    return out;
  },
  async update(table, id, patch) {
    const rows = s()[table];
    const i = rows.findIndex((r) => r.id === id);
    if (i < 0) throw new Error('Record not found');
    rows[i] = { ...rows[i], ...patch, updated_at: now() };
    persist();
    return delay(rows[i]);
  },
  async remove(table, id) {
    s()[table] = s()[table].filter((r) => r.id !== id);
    cascade(table, [id]);
    persist();
  },
  async removeWhere(table, col, val) {
    s()[table] = (s()[table] ?? []).filter((r) => r[col] !== val);
    persist();
  },
  async getSettings() {
    return delay(s().practice_settings);
  },
  async updateSettings(patch) {
    state.practice_settings = { ...s().practice_settings, ...patch };
    persist();
    return delay(state.practice_settings);
  },
  async nextInvoiceNumber() {
    const st = s().practice_settings;
    const n = st.next_invoice_number;
    st.next_invoice_number = n + 1;
    persist();
    return `${st.invoice_prefix}${String(n).padStart(4, '0')}`;
  },
};

// Mirror the ON DELETE behaviour of the SQL schema.
function cascade(table, ids) {
  const st = s();
  if (table === 'clients') {
    const apptIds = st.appointments.filter((a) => ids.includes(a.client_id)).map((a) => a.id);
    st.appointments = st.appointments.filter((a) => !ids.includes(a.client_id));
    st.session_notes = st.session_notes.filter((n) => !ids.includes(n.client_id));
    nullify('appointment_id', apptIds);
  }
  if (table === 'appointments') nullify('appointment_id', ids);
  if (table === 'invoices') st.invoice_items = st.invoice_items.filter((it) => !ids.includes(it.invoice_id));
  if (table === 'services') st.appointments.forEach((a) => ids.includes(a.service_id) && (a.service_id = null));
}

function nullify(col, ids) {
  for (const t of ['session_notes', 'invoice_items']) {
    s()[t].forEach((r) => ids.includes(r[col]) && (r[col] = null));
  }
}
