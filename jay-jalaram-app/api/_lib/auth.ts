import type { VercelRequest, VercelResponse } from '@vercel/node';
import { clerkClient } from '@clerk/clerk-sdk-node';

export async function getAuthUserId(req: VercelRequest): Promise<string | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7);
  
  try {
    const verification = await clerkClient.verifyToken(token);
    return verification.sub ?? null;
  } catch {
    return null;
  }
}

export function withAuth(
  handler: (req: VercelRequest, res: VercelResponse, userId: string) => Promise<unknown>
) {
  return async (req: VercelRequest, res: VercelResponse) => {
    const userId = await getAuthUserId(req);
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    return handler(req, res, userId);
  };
}