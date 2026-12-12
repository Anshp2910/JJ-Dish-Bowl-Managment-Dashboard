import { NextRequest } from 'next/server';
import { query } from '@/lib/db';
import { corsResponse } from '@/lib/cors';
import { getAuthFromRequest, createUnauthorizedResponse } from '@/lib/auth-verify';

function mapInventory(r: any) {
  return {
    id: r.id,
    code: r.code,
    name: r.name,
    dishQty: Number(r.dish_qty),
    bowlQty: Number(r.bowl_qty),
    combinedRatePerPc: Number(r.combined_rate_per_pc),
    dishMissingRate: Number(r.dish_missing_rate),
    bowlMissingRate: Number(r.bowl_missing_rate),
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
    const { code, name, dishQty, bowlQty, combinedRatePerPc, dishMissingRate, bowlMissingRate } = body;
    
    const patch: Record<string, unknown> = {};
    if (code !== undefined) {
      const trimmed = String(code).trim();
      if (!trimmed) return corsResponse({ error: 'Item code cannot be empty' }, { status: 400 });
      patch.code = trimmed;
    }
    if (name !== undefined) {
      const trimmed = String(name).trim();
      if (!trimmed) return corsResponse({ error: 'Item name cannot be empty' }, { status: 400 });
      patch.name = trimmed;
    }
    if (dishQty !== undefined) {
      const n = Number(dishQty);
      if (!Number.isInteger(n) || n < 0) return corsResponse({ error: 'Dish quantity must be a whole number of 0 or more' }, { status: 400 });
      patch.dishQty = n;
    }
    if (bowlQty !== undefined) {
      const n = Number(bowlQty);
      if (!Number.isInteger(n) || n < 0) return corsResponse({ error: 'Bowl quantity must be a whole number of 0 or more' }, { status: 400 });
      patch.bowlQty = n;
    }
    for (const [key, label] of [
      ['combinedRatePerPc', 'Combined rate'],
      ['dishMissingRate', 'Dish missing rate'],
      ['bowlMissingRate', 'Bowl missing rate'],
    ] as const) {
      const raw = (body as Record<string, unknown>)[key];
      if (raw === undefined) continue;
      const n = Number(raw);
      if (!Number.isFinite(n) || n < 0) {
        return corsResponse({ error: `${label} must be 0 or more` }, { status: 400 });
      }
      patch[key] = n;
    }

    if (Object.keys(patch).length === 0) return corsResponse({ error: 'No valid fields to update' }, { status: 400 });

    if (patch.code !== undefined) {
      const clash = await query(
        'SELECT 1 FROM public.inventory WHERE UPPER(code) = UPPER($1) AND id <> $2 LIMIT 1',
        [patch.code, id],
      );
      if (clash.length > 0) {
        return corsResponse({ error: `Item code ${patch.code} already exists` }, { status: 409 });
      }
    }
    
    const setClause = Object.keys(patch).map((k, i) => {
      const colMap: Record<string, string> = { 
        code: 'code', 
        name: 'name', 
        dishQty: 'dish_qty', 
        bowlQty: 'bowl_qty',
        combinedRatePerPc: 'combined_rate_per_pc',
        dishMissingRate: 'dish_missing_rate',
        bowlMissingRate: 'bowl_missing_rate'
      };
      return `${colMap[k]} = $${i + 2}`;
    }).join(', ');
    
    const values = [id, ...Object.values(patch)];
    const result = await query<any>(
      `UPDATE public.inventory SET ${setClause}, updated_at = $${values.length + 1} WHERE id = $1 RETURNING *`,
      [...values, new Date().toISOString()],
    );
    
    if (result.length === 0) return corsResponse({ error: 'Item not found' }, { status: 404 });
    return corsResponse(mapInventory(result[0]));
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
    const refs = await query<{ count: string }>(
      'SELECT COUNT(*)::text AS count FROM public.order_items WHERE inventory_id = $1',
      [id],
    );
    if (Number(refs[0]?.count ?? 0) > 0) {
      return corsResponse(
        { error: 'This item is used in existing orders and cannot be deleted' },
        { status: 409 },
      );
    }
    const result = await query('DELETE FROM public.inventory WHERE id = $1 RETURNING id', [id]);
    if (result.length === 0) return corsResponse({ error: 'Item not found' }, { status: 404 });
    return corsResponse({ success: true });
  } catch (e) {
    console.error(e);
    return corsResponse({ error: 'Internal server error' }, { status: 500 });
  }
}