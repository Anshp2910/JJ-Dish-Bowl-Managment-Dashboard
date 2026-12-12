import { NextRequest } from 'next/server';
import { query } from '@/lib/db';
import { corsResponse } from '@/lib/cors';
import { getAuthFromRequest, createUnauthorizedResponse } from '@/lib/auth-verify';

export async function GET(request: NextRequest) {
  const auth = await getAuthFromRequest(request);
  if (!auth) {
    return createUnauthorizedResponse();
  }

  try {
    const result = await query<any>('SELECT * FROM public.customers ORDER BY name');
    const customers = result.map(mapCustomer);
    return corsResponse(customers);
  } catch (e) {
    console.error(e);
    return corsResponse({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await getAuthFromRequest(req);
  if (!auth) {
    return createUnauthorizedResponse();
  }

  try {
    const body = await req.json();
    const { name, phone, address } = body;
    if (!name?.trim() || !/^[6-9]\d{9}$/.test(String(phone ?? ''))) {
      return corsResponse({ error: 'Valid customer name and 10-digit mobile number are required' }, { status: 400 });
    }
    const existing = await query<any>('SELECT * FROM public.customers WHERE phone = $1', [phone]);
    if (existing.length > 0) return corsResponse(mapCustomer(existing[0]));
    const id = `cust-${Date.now()}`;
    const stamp = new Date().toISOString();
    await query(
      'INSERT INTO public.customers (id, name, phone, address, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $5)',
      [id, name.trim(), phone, address ?? '', stamp],
    );
    return corsResponse({ id, name: name.trim(), phone, address: address ?? '', createdAt: stamp, updatedAt: stamp });
  } catch (e) {
    console.error(e);
    return corsResponse({ error: 'Internal server error' }, { status: 500 });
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