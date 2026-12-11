/**
 * Production delete-guard proof: create real rows, prove DELETE returns 409,
 * then truncate everything back to empty.
 */
import pg from 'pg';

const BASE = 'https://jay-jalaram-app.vercel.app';
let failed = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` -- ${detail}` : ''}`);
  if (!ok) failed += 1;
};

const api = async (path, options = {}) => {
  const res = await fetch(`${BASE}/api${path}`, {
    headers: { 'content-type': 'application/json' },
    ...options,
    signal: AbortSignal.timeout(45000),
  });
  const text = await res.text();
  let body = null;
  try { body = text ? JSON.parse(text) : null; } catch { body = text; }
  return { status: res.status, body };
};

const stamp = Date.now().toString().slice(-6);
const today = new Date();
const iso = (d) => d.toISOString().slice(0, 10);
const ret = new Date(today); ret.setDate(ret.getDate() + 2);

const inv = await api('/inventory', {
  method: 'POST',
  body: JSON.stringify({ code: `GRD-${stamp.slice(-2)}`, name: 'Guard Test Plate', totalQty: 5, rentedPrice: 10, missingCharge: 50 }),
});
check('create inventory', inv.status === 200 && inv.body?.id, `status=${inv.status}`);

const cust = await api('/customers', {
  method: 'POST',
  body: JSON.stringify({ name: 'Guard Test Customer', phone: `9${stamp}123`, address: 'Test address' }),
});
check('create customer', cust.status === 200 && cust.body?.id, `status=${cust.status}`);

const orderNo = `ORD-9${stamp.slice(-2)}`;
const ord = await api('/orders', {
  method: 'POST',
  body: JSON.stringify({
    orderNo,
    customerId: cust.body?.id,
    customerAddress: 'Test address',
    orderDate: iso(today),
    returnDate: iso(ret),
    items: [{ inventoryId: inv.body?.id, rentedQty: 1 }],
  }),
});
check('create order', ord.status === 200 && ord.body?.id, `status=${ord.status}`);

const delInv = await api(`/inventory/${inv.body?.id}`, { method: 'DELETE' });
check('DELETE referenced inventory => 409', delInv.status === 409, `status=${delInv.status} ${JSON.stringify(delInv.body)}`);

const delCust = await api(`/customers/${cust.body?.id}`, { method: 'DELETE' });
check('DELETE referenced customer => 409', delCust.status === 409, `status=${delCust.status} ${JSON.stringify(delCust.body)}`);

// Clean up directly (no reset endpoint in production by design).
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 2 });
for (const t of ['loss_log', 'order_items', 'orders', 'customers', 'inventory']) {
  await pool.query(`TRUNCATE TABLE public.${t} CASCADE`);
}
const counts = {};
for (const t of ['inventory', 'customers', 'orders', 'order_items', 'loss_log']) {
  counts[t] = Number((await pool.query(`SELECT COUNT(*)::int AS n FROM public.${t}`)).rows[0].n);
}
await pool.end();
check('database back to empty', Object.values(counts).every((n) => n === 0), JSON.stringify(counts));

const endpoints = await Promise.all(['/inventory', '/customers', '/orders', '/loss-log'].map((p) => api(p)));
check('public endpoints return []', endpoints.every((r) => Array.isArray(r.body) && r.body.length === 0), endpoints.map((r) => `${r.status}:${r.body?.length}`).join(' '));

process.exit(failed === 0 ? 0 : 1);
