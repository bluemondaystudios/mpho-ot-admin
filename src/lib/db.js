import { supabase } from './supabase';
import { localDb } from './localDb';

/**
 * Thin data layer shared by every page. Two interchangeable backends:
 * Supabase (production) and localStorage (demo mode, no account needed).
 *
 * Filters are tuples: ['eq' | 'neq' | 'gte' | 'gt' | 'lte' | 'lt' | 'in', column, value]
 */
function unwrap({ data, error }) {
  if (error) throw error;
  return data;
}

const remoteDb = {
  async list(table, { filters = [], order } = {}) {
    let q = supabase.from(table).select('*');
    for (const [op, col, val] of filters) q = q[op](col, val);
    if (order) q = q.order(order.column, { ascending: order.ascending ?? true });
    return unwrap(await q);
  },
  async get(table, id) {
    return unwrap(await supabase.from(table).select('*').eq('id', id).maybeSingle());
  },
  async insert(table, row) {
    return unwrap(await supabase.from(table).insert(row).select().single());
  },
  async insertMany(table, rows) {
    if (!rows.length) return [];
    return unwrap(await supabase.from(table).insert(rows).select());
  },
  async update(table, id, patch) {
    return unwrap(await supabase.from(table).update(patch).eq('id', id).select().single());
  },
  async remove(table, id) {
    unwrap(await supabase.from(table).delete().eq('id', id));
  },
  async removeWhere(table, col, val) {
    unwrap(await supabase.from(table).delete().eq(col, val));
  },
  async getSettings() {
    return unwrap(await supabase.from('practice_settings').select('*').eq('id', 1).single());
  },
  async updateSettings(patch) {
    return unwrap(await supabase.from('practice_settings').update(patch).eq('id', 1).select().single());
  },
  async nextInvoiceNumber() {
    return unwrap(await supabase.rpc('next_invoice_number'));
  },
};

export const db = supabase ? remoteDb : localDb;

/** Replace all line items of an invoice in one go (simplest correct edit model). */
export async function saveInvoiceItems(invoiceId, items) {
  await db.removeWhere('invoice_items', 'invoice_id', invoiceId);
  return db.insertMany(
    'invoice_items',
    items.map(({ id, ...it }, i) => ({ ...it, invoice_id: invoiceId, position: i })),
  );
}
