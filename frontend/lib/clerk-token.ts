/**
 * Global Clerk token refresher.
 *
 * Problem: api.ts reads the token from localStorage, but Clerk session
 * tokens expire every ~60 seconds in dev mode. We need to refresh the
 * token before each API call.
 *
 * Solution: Store the getToken function reference globally so api.ts
 * can call it inline to get a fresh token every time.
 */

type GetTokenFn = () => Promise<string | null>;

let _getToken: GetTokenFn | null = null;

export function registerGetToken(fn: GetTokenFn) {
  _getToken = fn;
}

export async function getFreshToken(): Promise<string | null> {
  if (!_getToken) return null;
  try {
    const token = await _getToken();
    return token;
  } catch {
    return null;
  }
}
