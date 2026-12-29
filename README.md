# Universe frontend

Next.js 15, React 19, Tailwind 4, Better Auth client. Talks to the Universe API with HttpOnly cookies.

```bash
npm install
cp .env.example .env.local   # set NEXT_PUBLIC_API_URL
npm run dev                  # http://localhost:3000
npm run test:refresh         # checks the silent-refresh rules against a fake API
```

## Staying signed in (silent refresh with refresh-token rotation)

The API sets two HttpOnly cookies: a short-lived `access_token` and a long-lived `refresh_token`.
All of the browser side lives in `src/lib/token-refresh.ts`:

- **On 401** from any API call, `apiFetch` (`src/lib/api.ts`) calls `POST /api/auth/refresh`, then retries the call once.
  It does this on any 401, not only `token_expired`, because the browser deletes an access cookie once its own lifetime
  is over and the API then sees "no token".
- **Rotation safe:** the refresh token is single-use, so the same one must never be sent twice. Calls that fail at the same
  moment share one refresh request, tabs take turns through the Web Locks API, and a refresh is skipped if another call or tab
  renewed in the last 10 seconds.
- **Before it expires:** while a signed-in tab is open it renews every `NEXT_PUBLIC_REFRESH_EVERY_MINUTES` (default 720),
  when the tab becomes visible again, and when the network comes back.
- **Refused refresh** (refresh token expired or already used): the person is signed out and, on a protected page,
  sent to `/login?reason=expired`. A network error or a 5xx never signs anyone out.
- **Sign out** in one tab signs out every open tab.

What the API must do on `POST /api/auth/refresh`: read the `refresh_token` cookie, answer `200 { "success": true }` and set a
new `access_token` and a NEW `refresh_token` cookie (`SameSite=None; Secure` when the site and API are on different domains).
Answer `401` when the refresh token is missing, expired or already used.

## Where things are

| Path | What it is |
| --- | --- |
| `src/lib/token-refresh.ts` | Refresh, rotation safety, keep-alive timer, cross-tab events |
| `src/lib/api.ts` | `apiFetch` with automatic refresh and retry |
| `src/lib/auth-client.ts` | Better Auth client, `signOut` that also signs out other tabs |
| `src/components/AuthProvider.tsx` | Starts keep-alive, reacts when the sign-in is lost |
| `src/app/globals.css` | Design tokens (colours, fonts) and component classes |
