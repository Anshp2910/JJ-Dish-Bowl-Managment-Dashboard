import { NextRequest } from 'next/server';
import { query } from '@/lib/db';
import { corsResponse } from '@/lib/cors';
import { getAuthFromRequest, createUnauthorizedResponse } from '@/lib/auth-verify';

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

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await getAuthFromRequest(request);
  if (!auth) {
    return createUnauthorizedResponse();
  }

  try {
    const { id } = await params;
    const body = await request.json();
    const { name, phone, address } = body;
    if (phone && !/^[6-9]\d{9}$/.test(String(phone ?? ''))) {
      return corsResponse({ error: 'Enter a valid 10-digit mobile number' }, { status: 400 });
    }
    const patch: Record<string, unknown> = {};
    if (name) patch.name = name.trim();
    if (phone) patch.phone = phone;
    if (address !== undefined) patch.address = address.trim();
    if (Object.keys(patch).length === 0) return corsResponse({ error: 'No valid fields to update' }, { status: 400 });
    const setClause = Object.keys(patch).map((k, i) => `${k} = $${i + 2}`).join(', ');
    const values = [id, ...Object.values(patch)];
    const result = await query<any>(
      `UPDATE public.customers SET ${setClause}, updated_at = $${values.length + 1} WHERE id = $1 RETURNING *`,
      [...values, new Date().toISOString()],
    );
    if (result.length === 0) return corsResponse({ error: 'Customer not found' }, { status: 404 });
    return corsResponse(mapCustomer(result[0]));
  } catch (e) {
    console.error(e);
    return corsResponse({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await getAuthFromRequest(request);
  if (!auth) {
    return createUnauthorizedResponse();
  }

  try {
    const { id } = await params;
    const result = await query('DELETE FROM public.customers WHERE id = $1 RETURNING id', [id]);
    if (result.length === 0) return corsResponse({ error: 'Customer not found' }, { status: 404 });
    return corsResponse({ success: true });
  } catch (e) {
    console.error(e);
    return corsResponse({ error: 'Internal server error' }, { status: 500 });
  }
}