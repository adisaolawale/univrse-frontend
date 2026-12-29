// Silent token refresh with refresh-token rotation, on the browser side.
//
// How it fits together:
//   - The API keeps two HttpOnly cookies: a short-lived access_token and a long-lived refresh_token.
//   - When the access token runs out, POST /api/auth/refresh swaps the refresh token for a NEW pair.
//     The old refresh token stops working straight away (rotation).
//   - Because the old token dies, the same refresh token must never be sent twice. So this file makes
//     sure only ONE refresh runs at a time: across calls in a tab, and across tabs (Web Locks).
//   - Nobody should have to sign in again just because time passed, so the app also renews on a timer
//     and whenever the tab comes back into view.

import { API_URL, REFRESH_EVERY_MS } from "./config";

export type RefreshOutcome =
  | "refreshed" // new tokens were issued
  | "recent" // another call or tab renewed a moment ago, the cookies are already new
  | "expired" // the server refused: refresh token missing, expired or already used
  | "offline"; // network problem or server error: nothing is known to be wrong with the sign-in

export type AuthEvent =
  | { type: "refreshed"; at: number }
  | { type: "lost"; reason: "expired" | "signed-out" };

const LAST_KEY = "universe:last-renewal";
const LOCK_NAME = "universe:renew";
const CHANNEL_NAME = "universe-auth";
const RECENT_MS = 10_000;

const listeners = new Set<(event: AuthEvent) => void>();
let channel: BroadcastChannel | null | undefined;

function isAuthEvent(value: unknown): value is AuthEvent {
  const v = value as AuthEvent | null;
  return !!v && (v.type === "refreshed" || (v.type === "lost" && (v.reason === "expired" || v.reason === "signed-out")));
}

function getChannel(): BroadcastChannel | null {
  if (channel !== undefined) return channel;
  try {
    channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(CHANNEL_NAME) : null;
    (channel as unknown as { unref?: () => void } | null)?.unref?.();
    channel?.addEventListener("message", (message) => {
      if (isAuthEvent(message.data)) notify(message.data); // from another tab: tell this tab, don't echo it back
    });
  } catch {
    channel = null;
  }
  return channel;
}

function notify(event: AuthEvent) {
  listeners.forEach((listener) => {
    try {
      listener(event);
    } catch {
      /* one bad listener must not stop the others */
    }
  });
}

function emit(event: AuthEvent) {
  notify(event);
  getChannel()?.postMessage(event);
}

/** Listen for renewals and for losing the sign-in, in this tab and in other tabs. */
export function onAuthEvent(listener: (event: AuthEvent) => void): () => void {
  getChannel();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function lastRenewalAt(): number | null {
  try {
    const raw = localStorage.getItem(LAST_KEY);
    const value = raw ? Number(raw) : NaN;
    return Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

function setLastRenewal(at: number) {
  try {
    localStorage.setItem(LAST_KEY, String(at));
  } catch {
    /* private mode: renewal still works, it just can't be remembered between reloads */
  }
}

function clearLastRenewal() {
  try {
    localStorage.removeItem(LAST_KEY);
  } catch {
    /* ignore */
  }
}

/** The next automatic renewal is due at this time (or null when nothing is known yet). */
export function nextRenewalAt(): number | null {
  const last = lastRenewalAt();
  return last ? last + REFRESH_EVERY_MS : null;
}

/** Call right after a successful sign-in or sign-up: the tokens are brand new. */
export function markSignedIn() {
  setLastRenewal(Date.now());
}

/** Call when the person signs out on purpose. Other tabs are told too. */
export function announceSignedOut() {
  clearLastRenewal();
  emit({ type: "lost", reason: "signed-out" });
}

async function callRefreshEndpoint(force: boolean): Promise<RefreshOutcome> {
  // Inside the lock: if another tab (or an earlier call) renewed a moment ago, the browser's cookies are already
  // the new pair. Sending the old refresh token again is exactly what rotation punishes, so skip the call.
  const last = lastRenewalAt();
  if (!force && last && Date.now() - last < RECENT_MS) return "recent";

  try {
    const res = await fetch(`${API_URL}/api/auth/refresh`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
    });

    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      if (data?.success !== false) {
        const at = Date.now();
        setLastRenewal(at);
        emit({ type: "refreshed", at });
        return "refreshed";
      }
    }
    if (res.status === 401 || res.status === 403 || res.ok) {
      clearLastRenewal();
      emit({ type: "lost", reason: "expired" });
      return "expired";
    }
    return "offline"; // 429, 5xx...: the server is struggling, the sign-in itself is not known to be bad
  } catch {
    return "offline";
  }
}

async function runRefresh(force: boolean): Promise<RefreshOutcome> {
  const locks = typeof navigator !== "undefined" ? (navigator as Navigator & { locks?: LockManager }).locks : undefined;
  if (locks?.request) {
    // One refresh at a time across every open tab of this site.
    return locks.request(LOCK_NAME, () => callRefreshEndpoint(force));
  }
  return callRefreshEndpoint(force);
}

let inFlight: Promise<RefreshOutcome> | null = null;

/** Renew the tokens. Any number of callers at once share one request. */
export function refreshSession(options: { force?: boolean } = {}): Promise<RefreshOutcome> {
  if (!inFlight) {
    inFlight = runRefresh(Boolean(options.force)).finally(() => {
      inFlight = null;
    });
  }
  return inFlight;
}

/**
 * Keeps a signed-in tab signed in: renews on a timer, when the tab becomes visible again, and when the
 * network comes back. Returns a function that stops it.
 */
export function startKeepAlive(): () => void {
  if (typeof window === "undefined") return () => {};

  const check = () => {
    if (document.visibilityState === "hidden") return;
    const last = lastRenewalAt();
    if (!last) {
      markSignedIn(); // signed in before this was tracked (or via Google): start counting from now
      return;
    }
    if (Date.now() - last >= REFRESH_EVERY_MS) void refreshSession();
  };

  const timer = window.setInterval(check, 60_000);
  window.addEventListener("focus", check);
  window.addEventListener("online", check);
  document.addEventListener("visibilitychange", check);
  check();

  return () => {
    window.clearInterval(timer);
    window.removeEventListener("focus", check);
    window.removeEventListener("online", check);
    document.removeEventListener("visibilitychange", check);
  };
}
