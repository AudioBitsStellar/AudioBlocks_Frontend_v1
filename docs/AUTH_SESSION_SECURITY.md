# Route session security

Protected Next.js routes authorize only with the `audioblocks_session` HttpOnly cookie.

The browser-readable access token is still retained temporarily because the listener frontend calls the separate AudioBlocks API origin with an `Authorization: Bearer` header. It is **not** accepted by middleware as proof that a user may enter a protected route.

Before `POST /api/session` writes the HttpOnly cookie, the Next.js server presents the access token to the backend's authenticated profile endpoint. A backend 401/403 is rejected and an unavailable verifier fails closed. Raw Privy cookies are likewise not treated as route authorization evidence.

This keeps JWT signing keys out of the frontend while making the token issuer the authority for session establishment. Token refresh must successfully re-establish the verified HttpOnly session before the refreshed token is accepted.

## Login, register, and logout sequence

1. The wallet flow signs a timestamped login message and calls `POST /api/auth/login` through `lib/apiClient.ts`.
2. If the backend answers that the user does not exist, `hooks/useAuth.tsx` calls `POST /api/auth/register` and continues with the new token.
3. Before any browser cookie is written, the frontend calls `POST /api/session` so the Next.js route verifies the token with `GET /api/users/profile` and sets the `audioblocks_session` HttpOnly cookie. Middleware only trusts this cookie, so a fresh login is not redirected back to `/login`.
4. Only after `POST /api/session` succeeds does the flow set the readable `audioblocks_jwt` cookie with `secure` in production, `SameSite=Strict`, `Path=/`, and a 7-day expiry (matching the HttpOnly session cookie). The same shared `AUTH.COOKIE_OPTIONS` are used by `refreshAccessToken()`.
5. On a `401`, `apiClient` calls `POST /api/auth/refresh`. The refreshed token is posted to `POST /api/session` first; cookies are updated only if that verification succeeds. Otherwise the session is cleared and the caller gets an `AuthError`.
6. Logout calls `hooks/useLogout.ts`, clears the browser cookies through `clearSession()`, and sends `DELETE /api/session` so the HttpOnly cookie is removed as well.
7. `hooks/useSessionExpiry.ts` reads the JWT expiry, offers an extension near expiry, and attempts a silent refresh instead of failing silently when a token has already expired.

## Shared API client

Use `apiClient` from `lib/apiClient.ts` for backend calls: it reads `NEXT_PUBLIC_API_URL` once, normalizes `/api` suffixes, attaches `Authorization: Bearer <audioblocks_jwt>`, adds a request id, retries transient errors, and refreshes/clears the session on `401`. See `docs/DATA_FETCHING.md` for usage examples in new hooks.
