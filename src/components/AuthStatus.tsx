"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useSession, signOut } from "@/lib/auth-client";
import { getUserData, getSession } from "@/lib/api";
import { API_URL, REFRESH_EVERY_MS } from "@/lib/config";
import { lastRenewalAt, onAuthEvent, refreshSession } from "@/lib/token-refresh";
import { Chevron, Spinner } from "./icons";

type UserData = {
  success?: boolean;
  user?: any;
  message?: string;
  code?: string;
};

type LogEntry = { at: number; text: string };

function duration(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 45) return "a few seconds";
  const m = Math.round(s / 60);
  if (m < 60) return m === 1 ? "1 minute" : `${m} minutes`;
  const h = Math.round(m / 60);
  if (h < 36) return h === 1 ? "1 hour" : `${h} hours`;
  const d = Math.round(h / 24);
  return d === 1 ? "1 day" : `${d} days`;
}

const clock = (at: number) => new Date(at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });

const initials = (name?: string | null, email?: string | null) => {
  const source = (name || email || "?").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : source.slice(0, 2);
  return letters.toUpperCase();
};

/** A ring that empties as the next automatic renewal gets closer. */
function RenewalRing({ lastAt, now }: { lastAt: number | null; now: number }) {
  const r = 44;
  const circumference = 2 * Math.PI * r;
  const used = lastAt ? Math.min(1, Math.max(0, (now - lastAt) / REFRESH_EVERY_MS)) : 0;
  return (
    <svg viewBox="0 0 110 110" className="h-28 w-28 shrink-0 -rotate-90" aria-hidden="true">
      <circle cx="55" cy="55" r={r} fill="none" stroke="var(--color-line)" strokeWidth="9" />
      <circle
        cx="55"
        cy="55"
        r={r}
        fill="none"
        stroke="var(--color-brand)"
        strokeWidth="9"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={circumference * used}
        style={{ transition: "stroke-dashoffset 0.6s" }}
      />
    </svg>
  );
}

export default function AuthStatus() {
  const router = useRouter();
  const { data: session, isPending, error: sessionError, refetch } = useSession();
  const [userData, setUserData] = useState<UserData | null>(null);
  const [userDataStatus, setUserDataStatus] = useState<number | null>(null);
  const [rawSession, setRawSession] = useState<any>(null);
  const [loadingUser, setLoadingUser] = useState(false);
  const [renewing, setRenewing] = useState(false);
  const [notice, setNotice] = useState<{ kind: "ok" | "warn" | "error"; text: string } | null>(null);
  const [cookieInfo, setCookieInfo] = useState("");
  const [lastAt, setLastAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [log, setLog] = useState<LogEntry[]>([]);

  const loadUserData = useCallback(async () => {
    setLoadingUser(true);
    try {
      const { status, data } = await getUserData();
      setUserDataStatus(status);
      setUserData(data);
    } catch (e: any) {
      setUserData({ success: false, message: e?.message || "Network error" });
      setUserDataStatus(0);
    } finally {
      setLoadingUser(false);
    }
  }, []);

  const loadRawSession = useCallback(async () => {
    setRawSession(await getSession());
  }, []);

  const handleRefresh = async () => {
    setRenewing(true);
    setNotice(null);
    const outcome = await refreshSession({ force: true });
    setRenewing(false);
    if (outcome === "refreshed" || outcome === "recent") {
      setNotice({ kind: "ok", text: "Renewed. You have a fresh sign-in on this device." });
      await refetch();
      await loadUserData();
      await loadRawSession();
    } else if (outcome === "offline") {
      setNotice({ kind: "warn", text: "Couldn't reach Universe. You're still signed in. Try again in a moment." });
    } else {
      setNotice({ kind: "error", text: "Your renewal key has expired or was already used. Sign in again." });
    }
  };

  const handleSignOut = async () => {
    await signOut();
    setUserData(null);
    setRawSession(null);
    setUserDataStatus(null);
    window.location.href = "/login";
  };

  // Signed out (or never signed in): go to the sign-in page
  useEffect(() => {
    if (!isPending && !session?.user) router.replace("/login");
  }, [isPending, session?.user, router]);

  useEffect(() => {
    setCookieInfo(
      document.cookie
        ? `Cookies this page can see: ${document.cookie}`
        : "No cookies visible to scripts. That's correct: the sign-in cookies are HttpOnly."
    );
    loadRawSession();
    if (session?.user) loadUserData();
  }, [session?.user?.id, loadRawSession, loadUserData]);

  // Track the last renewal, and keep a short log of renewals for the developer panel
  useEffect(() => {
    setLastAt(lastRenewalAt());
    return onAuthEvent((event) => {
      if (event.type === "refreshed") {
        setLastAt(event.at);
        setLog((l) => [{ at: event.at, text: "Tokens renewed" }, ...l].slice(0, 8));
      } else {
        setLog((l) => [{ at: Date.now(), text: event.reason === "expired" ? "Renewal refused: sign-in lost" : "Signed out" }, ...l].slice(0, 8));
      }
    });
  }, []);

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(t);
  }, []);

  if (isPending || !session?.user) {
    return (
      <div className="card p-10 text-center" role="status">
        <Spinner className="mx-auto h-7 w-7 text-brand" />
        <p className="mt-3 text-sm text-ink-soft">{isPending ? "Checking your sign-in" : "Taking you to the sign-in page"}</p>
        {!isPending && (
          <Link href="/login" className="link mt-2 inline-block text-sm">
            Go now
          </Link>
        )}
      </div>
    );
  }

  const user = session.user;
  const nextDue = lastAt ? lastAt + REFRESH_EVERY_MS : null;

  return (
    <div className="space-y-5">
      {sessionError && <div className="alert alert-error">Session error: {String(sessionError)}</div>}
      {notice && (
        <div className={`alert ${notice.kind === "ok" ? "alert-ok" : notice.kind === "warn" ? "alert-warn" : "alert-error"}`} role="status">
          {notice.text}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Account */}
        <section className="card p-6" aria-labelledby="account-title">
          <div className="flex items-center gap-4">
            <span
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand font-display text-xl font-bold text-white"
              aria-hidden="true"
            >
              {initials(user.name, user.email)}
            </span>
            <div className="min-w-0">
              <h2 id="account-title" className="truncate text-xl font-bold">
                {user.name || "Your account"}
              </h2>
              <p className="truncate text-sm text-ink-soft">{user.email}</p>
            </div>
          </div>

          <dl className="mt-6 space-y-4 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-ink-soft">Email status</dt>
              <dd>
                {user.emailVerified ? (
                  <span className="badge badge-ok">Verified</span>
                ) : (
                  <span className="badge badge-warn">Not verified yet</span>
                )}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-4">
              <dt className="shrink-0 text-ink-soft">Account ID</dt>
              <dd className="break-all text-right font-mono text-xs">{user.id}</dd>
            </div>
          </dl>
        </section>

        {/* Sign-in status */}
        <section className="card p-6" aria-labelledby="session-title">
          <div className="flex items-center gap-5">
            <div className="relative">
              <RenewalRing lastAt={lastAt} now={now} />
              <span className="absolute inset-0 flex items-center justify-center">
                <span className="h-3 w-3 rounded-full bg-sun" aria-hidden="true" />
              </span>
            </div>
            <div>
              <h2 id="session-title" className="text-xl font-bold">
                You&apos;re signed in
              </h2>
              <p className="mt-1 text-sm text-ink-soft">
                {lastAt ? `Renewed ${duration(now - lastAt)} ago.` : "Waiting for the first renewal."}{" "}
                {nextDue && (nextDue > now ? `Next automatic renewal in ${duration(nextDue - now)}.` : "Renewing now.")}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            <button onClick={handleRefresh} disabled={renewing} className="btn btn-primary btn-sm">
              {renewing ? (
                <>
                  <Spinner className="h-3.5 w-3.5" /> Renewing
                </>
              ) : (
                "Renew now"
              )}
            </button>
            <button onClick={handleSignOut} className="btn btn-danger btn-sm">
              Sign out
            </button>
          </div>
        </section>
      </div>

      {/* Protected API */}
      <section className="card" aria-labelledby="data-title">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-4">
          <div>
            <h2 id="data-title" className="text-lg font-bold">
              Your data
            </h2>
            <p className="text-sm text-ink-soft">
              Fetched from <code className="text-xs">GET /api/user/data</code>, which needs you to be signed in.
            </p>
          </div>
          <div className="flex items-center gap-3">
            {userDataStatus !== null && (
              <span className={`badge ${userDataStatus === 200 ? "badge-ok" : "badge-warn"}`}>
                {userDataStatus === 200 ? "200 OK" : userDataStatus === 0 ? "No response" : userDataStatus}
              </span>
            )}
            <button onClick={loadUserData} disabled={loadingUser} className="btn btn-ghost btn-sm">
              {loadingUser ? "Loading" : "Reload"}
            </button>
          </div>
        </div>
        <div className="p-6">
          <pre className="pre-box" tabIndex={0}>
            {userData ? JSON.stringify(userData, null, 2) : "Loading your data"}
          </pre>
        </div>
      </section>

      {/* Developer details */}
      <details className="card disclosure">
        <summary className="px-6 py-4">
          <span>
            <span className="block text-lg font-bold font-display">Developer details</span>
            <span className="block text-sm text-ink-soft">Cookies, the raw session and a log of renewals.</span>
          </span>
          <Chevron />
        </summary>

        <div className="space-y-6 border-t border-line p-6">
          <div>
            <h3 className="text-sm font-bold">Cookies</h3>
            <pre className="pre-box mt-2" tabIndex={0}>
              {cookieInfo}
            </pre>
            <p className="hint">
              API base: <code>{API_URL}</code>
            </p>
          </div>

          <div>
            <h3 className="text-sm font-bold">Renewal log</h3>
            <pre className="pre-box mt-2" tabIndex={0}>
              {log.length ? log.map((l) => `${clock(l.at)}  ${l.text}`).join("\n") : "Nothing yet. Renewals show up here as they happen."}
            </pre>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Better Auth session</h3>
              <button onClick={loadRawSession} className="link text-sm">
                Reload
              </button>
            </div>
            <pre className="pre-box mt-2" tabIndex={0}>
              {rawSession ? JSON.stringify(rawSession, null, 2) : "null / not loaded"}
            </pre>
          </div>
        </div>
      </details>
    </div>
  );
}
