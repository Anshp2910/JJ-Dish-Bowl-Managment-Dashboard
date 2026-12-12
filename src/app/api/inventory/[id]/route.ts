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
    if (code) patch.code = code;
    if (name) patch.name = name;
    if (dishQty !== undefined) patch.dishQty = dishQty;
    if (bowlQty !== undefined) patch.bowlQty = bowlQty;
    if (combinedRatePerPc !== undefined) patch.combinedRatePerPc = combinedRatePerPc;
    if (dishMissingRate !== undefined) patch.dishMissingRate = dishMissingRate;
    if (bowlMissingRate !== undefined) patch.bowlMissingRate = bowlMissingRate;
    
    if (Object.keys(patch).length === 0) return corsResponse({ error: 'No valid fields to update' }, { status: 400 });
    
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
    const result = await query('DELETE FROM public.inventory WHERE id = $1 RETURNING id', [id]);
    if (result.length === 0) return corsResponse({ error: 'Item not found' }, { status: 404 });
    return corsResponse({ success: true });
  } catch (e) {
    console.error(e);
    return corsResponse({ error: 'Internal server error' }, { status: 500 });
  }
}