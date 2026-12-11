import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET() {
  try {
    const result = await query<any>('SELECT * FROM public.inventory ORDER BY code');
    const inventory = result.map(mapInventory);
    return NextResponse.json(inventory);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { code, name, totalQty, rentedPrice, missingCharge } = body;
    if (!code || !name || !Number.isInteger(totalQty) || totalQty < 1) {
      return NextResponse.json({ error: 'Item code, name and a valid total quantity are required' }, { status: 400 });
    }
    const clash = await query('SELECT 1 FROM public.inventory WHERE UPPER(code) = UPPER($1) LIMIT 1', [code]);
    if (clash.length > 0) return NextResponse.json({ error: `Item code ${code} already exists` }, { status: 409 });
    const id = `inv-${Date.now()}`;
    const stamp = new Date().toISOString();
    await query(
      `INSERT INTO public.inventory (id, code, name, total_qty, available_qty, rented_price, missing_charge, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $4, $5, $6, $7, $7)`,
      [id, code, name, totalQty, rentedPrice ?? 0, missingCharge ?? 0, stamp],
    );
    return NextResponse.json({ id, code, name, totalQty, availableQty: totalQty, rentedPrice: rentedPrice ?? 0, missingCharge: missingCharge ?? 0, createdAt: stamp, updatedAt: stamp });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

function mapInventory(r: any) {
  return {
    id: r.id,
    code: r.code,
    name: r.name,
    totalQty: Number(r.total_qty),
    availableQty: Number(r.available_qty),
    rentedPrice: Number(r.rented_price),
    missingCharge: Number(r.missing_charge),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}