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
    const result = await query<any>('SELECT * FROM public.inventory ORDER BY code');
    const inventory = result.map(mapInventory);
    return corsResponse(inventory);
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
    const {
      code: rawCode,
      name: rawName,
      dishQty: rawDishQty,
      bowlQty: rawBowlQty,
      combinedRatePerPc: rawRate,
      dishMissingRate: rawDishRate,
      bowlMissingRate: rawBowlRate,
    } = body;

    const code = String(rawCode ?? '').trim();
    const name = String(rawName ?? '').trim();
    const dishQty = Number(rawDishQty);
    const bowlQty = Number(rawBowlQty);
    const combinedRatePerPc = Number(rawRate ?? 0);
    const dishMissingRate = Number(rawDishRate ?? 0);
    const bowlMissingRate = Number(rawBowlRate ?? 0);

    if (!code || !name) {
      return corsResponse({ error: 'Item code and name are required' }, { status: 400 });
    }
    if (!Number.isInteger(dishQty) || dishQty < 0 || !Number.isInteger(bowlQty) || bowlQty < 0) {
      return corsResponse({ error: 'Dish and bowl quantities must be whole numbers of 0 or more' }, { status: 400 });
    }
    if (dishQty + bowlQty < 1) {
      return corsResponse({ error: 'At least one dish or bowl is required' }, { status: 400 });
    }
    for (const [value, label] of [
      [combinedRatePerPc, 'Combined rate'],
      [dishMissingRate, 'Dish missing rate'],
      [bowlMissingRate, 'Bowl missing rate'],
    ] as const) {
      if (!Number.isFinite(value) || value < 0) {
        return corsResponse({ error: `${label} must be 0 or more` }, { status: 400 });
      }
    }

    const clash = await query('SELECT 1 FROM public.inventory WHERE UPPER(code) = UPPER($1) LIMIT 1', [code]);
    if (clash.length > 0) return corsResponse({ error: `Item code ${code} already exists` }, { status: 409 });
    
    const id = `inv-${Date.now()}`;
    const stamp = new Date().toISOString();
    await query(
      `INSERT INTO public.inventory (id, code, name, dish_qty, bowl_qty, combined_rate_per_pc, dish_missing_rate, bowl_missing_rate, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $9)`,
      [id, code, name, dishQty, bowlQty, combinedRatePerPc, dishMissingRate, bowlMissingRate, stamp],
    );
    return corsResponse({ 
      id, 
      code, 
      name, 
      dishQty, 
      bowlQty,
      combinedRatePerPc,
      dishMissingRate,
      bowlMissingRate,
      createdAt: stamp, 
      updatedAt: stamp 
    });
  } catch (e) {
    console.error(e);
    return corsResponse({ error: 'Internal server error' }, { status: 500 });
  }
}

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