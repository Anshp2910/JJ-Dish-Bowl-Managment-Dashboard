import type { VercelRequest, VercelResponse } from '@vercel/node';
import { query } from './db.js';
import { withAuth } from './_lib/auth.js';

async function handleGet(_req: VercelRequest, res: VercelResponse) {
  const result = await query<any>('SELECT * FROM public.customers ORDER BY name');
  res.json(result.map(mapCustomer));
}

async function handlePost(req: VercelRequest, res: VercelResponse) {
  const { name, phone, address } = req.body;
  if (!name?.trim() || !/^[6-9]\d{9}$/.test(String(phone ?? ''))) {
    return res.status(400).json({ error: 'Valid customer name and 10-digit mobile number are required' });
  }
  const existing = await query<any>('SELECT * FROM public.customers WHERE phone = $1', [phone]);
  if (existing.length > 0) return res.json(mapCustomer(existing[0]));
  const id = `cust-${Date.now()}`;
  const stamp = new Date().toISOString();
  await query(
    'INSERT INTO public.customers (id, name, phone, address, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $5)',
    [id, name.trim(), phone, address ?? '', stamp],
  );
  res.json({ id, name: name.trim(), phone, address: address ?? '', createdAt: stamp, updatedAt: stamp });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const { method } = req;
  try {
    if (method === 'GET') {
      await handleGet(req, res);
    } else if (method === 'POST') {
      await withAuth(handlePost)(req, res);
    } else {
      res.setHeader('Allow', ['GET', 'POST']);
      res.status(405).end(`Method ${method} Not Allowed`);
    }
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal server error' });
  }
}

function mapCustomer(r: any) {
  return {
    id: r.id,
    name: r.name,
    phone: r.phone,
    address: r.address,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}