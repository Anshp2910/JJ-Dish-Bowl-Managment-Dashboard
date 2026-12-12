import { NextRequest } from 'next/server';
import { corsResponse } from '@/lib/cors';
import { getAuthFromRequest, createUnauthorizedResponse } from '@/lib/auth-verify';

/**
 * Sample-data seeding is intentionally disabled. The inventory must start
 * empty and only contain items the user explicitly adds.
 */
export async function POST(request: NextRequest) {
  const auth = await getAuthFromRequest(request);
  if (!auth) {
    return createUnauthorizedResponse();
  }
  return corsResponse(
    {
      seeded: false,
      message:
        'Sample data seeding is disabled. Add inventory items through the Inventory page.',
    },
    { status: 410 },
  );
}
