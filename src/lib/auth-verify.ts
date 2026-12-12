// ===========================
// JWT Token Verification Utility
// Works in both middleware (edge) and API routes (node)
// ===========================

export interface AuthPayload {
  id: string;
  email: string;
  name?: string | null;
  exp?: number;
}

export async function verifyAuthToken(token: string): Promise<AuthPayload | null> {
  try {
    const SECRET = process.env.NEXTAUTH_SECRET || 'fallback-secret';
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(SECRET),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign', 'verify']
    );

    const [headerB64, payloadB64, signatureB64] = token.split('.');
    const data = `${headerB64}.${payloadB64}`;
    const signature = new Uint8Array(
      atob(signatureB64.replace(/-/g, '+').replace(/_/g, '/'))
        .split('')
        .map(c => c.charCodeAt(0))
    );

    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      signature,
      new TextEncoder().encode(data)
    );

    if (!valid) {
      return null;
    }

    const payload = JSON.parse(atob(payloadB64.replace(/-/g, '+').replace(/_/g, '/')));
    
    // Check expiration
    if (payload.exp && payload.exp * 1000 < Date.now()) {
      return null;
    }

    return {
      id: payload.id,
      email: payload.email,
      name: payload.name || null,
      exp: payload.exp,
    };
  } catch (error) {
    console.error('Auth verification failed:', error);
    return null;
  }
}

export function createUnauthorizedResponse() {
  return new Response(
    JSON.stringify({ error: 'Unauthorized' }),
    { 
      status: 401, 
      headers: { 'Content-Type': 'application/json' } 
    }
  );
}

export function createInvalidTokenResponse() {
  return new Response(
    JSON.stringify({ error: 'Invalid token' }),
    { 
      status: 401, 
      headers: { 'Content-Type': 'application/json' } 
    }
  );
}

export async function getAuthFromRequest(request: Request): Promise<AuthPayload | null> {
  const authToken = request.headers.get('cookie')?.split('; ').find(c => c.startsWith('auth_token='))?.split('=')[1];
  
  if (!authToken) {
    return null;
  }
  
  return verifyAuthToken(authToken);
}