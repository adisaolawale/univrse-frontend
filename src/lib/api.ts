"use client";

import { API_URL } from "./config";
import { refreshSession } from "./token-refresh";

type ApiOptions = RequestInit & {
  /** Don't renew the tokens and retry when the API answers 401 */
  skipRefresh?: boolean;
};

/**
 * Renew the tokens by hand (the "Renew now" button). Returns true when new tokens were issued.
 */
export async function refreshAccessToken(): Promise<boolean> {
  const outcome = await refreshSession({ force: true });
  return outcome === "refreshed" || outcome === "recent";
}

/**
 * fetch() for the Universe API:
 * - always sends the cookies
 * - on 401 it renews the tokens ONCE (shared by every request that failed at the same time) and retries
 * - if renewing is refused, the 401 is returned and the app is told the sign-in is lost
 *
 * It renews on ANY 401, not only token_expired: once the access cookie's own lifetime is over the browser
 * deletes it, and the API then sees "no token" instead of "expired token".
 */
export async function apiFetch(path: string, options: ApiOptions = {}): Promise<Response> {
  const { skipRefresh, ...init } = options;
  const url = path.startsWith("http") ? path : `${API_URL}${path.startsWith("/") ? path : `/${path}`}`;

  const doFetch = () =>
    fetch(url, {
      ...init,
      credentials: "include",
      headers: {
        ...(init.body && !(init.body instanceof FormData) ? { "Content-Type": "application/json" } : {}),
        ...init.headers,
      },
    });

  let res = await doFetch();

  const isAuthRoute = new URL(url, API_URL).pathname.startsWith("/api/auth/");
  if (res.status === 401 && !skipRefresh && !isAuthRoute) {
    const outcome = await refreshSession();
    if (outcome === "refreshed" || outcome === "recent") {
      res = await doFetch();
    }
  }

  return res;
}

/** GET /api/user/data (protected) */
export async function getUserData() {
  const res = await apiFetch("/api/user/data");
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

/** Better Auth's own session endpoint (cookie based) */
export async function getSession() {
  const res = await fetch(`${API_URL}/api/auth/get-session`, { credentials: "include" });
  if (!res.ok) return null;
  return res.json().catch(() => null);
}
