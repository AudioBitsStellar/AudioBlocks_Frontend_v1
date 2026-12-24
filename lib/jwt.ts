/**
 * JWT payload helpers with no dependencies, so the Edge middleware can import
 * them without pulling in browser-only modules. Signature checks are the API's
 * job; these only read claims.
 */

/**
 * Decodes the payload segment of a JWT. Segments are base64url (`-`, `_`, no
 * `=` padding), which `atob` alone rejects, so the segment is converted and
 * padded first. Uses only `atob`, so it also runs in the Edge runtime.
 *
 * @returns The payload object, or null when there is no payload segment or it
 * is not base64url-encoded JSON.
 */
export function decodeJwtPayload(token: string): Record<string, unknown> | null {
  const segment = token.split('.')[1];
  if (!segment) return null;
  try {
    const base64 = segment.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const payload: unknown = JSON.parse(atob(padded));
    return payload !== null && typeof payload === 'object' && !Array.isArray(payload)
      ? (payload as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

/**
 * Whether a session JWT should be treated as expired for routing. A malformed
 * token counts as expired; a token without an `exp` claim does not.
 */
export function isJwtExpired(token: string, nowMs: number = Date.now()): boolean {
  if (token.split('.').length !== 3) return true;
  const payload = decodeJwtPayload(token);
  if (!payload) return true;
  if (typeof payload.exp !== 'number') return false;
  return nowMs / 1000 > payload.exp;
}
