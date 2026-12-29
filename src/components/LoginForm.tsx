"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signIn, useSession } from "@/lib/auth-client";
import { markSignedIn } from "@/lib/token-refresh";
import { GoogleIcon, Spinner } from "./icons";
import PasswordField from "./PasswordField";

export default function LoginForm({ reason }: { reason?: string }) {
  const router = useRouter();
  const { data: session } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  // Already signed in (for example from another tab): nothing to do here
  useEffect(() => {
    if (session?.user) router.replace("/dashboard");
  }, [session?.user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      const { error: err } = await signIn.email({
        email: email.trim(),
        password,
      });

      if (err) {
        const code = (err as any)?.code || "";
        if (code === "EMAIL_NOT_VERIFIED") {
          setInfo(
            "Your email isn't verified yet. We sent a new verification link. Open it, then sign in again."
          );
        } else {
          setError(err.message || "Sign in failed. Check your email and password.");
        }
        return;
      }

      markSignedIn();
      router.push("/dashboard");
      router.refresh();
    } catch (e: any) {
      setError(e?.message || "Can't reach Universe. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      await signIn.social({
        provider: "google",
        callbackURL: typeof window !== "undefined" ? `${window.location.origin}/dashboard` : "/dashboard",
      });
    } catch (e: any) {
      setError(
        e?.message ||
          "Google sign-in didn't start. Try again, or sign in with your email."
      );
      setGoogleLoading(false);
    }
  };

  return (
    <div className="w-full max-w-[26rem]">
      <h1 className="text-4xl font-bold">Welcome back</h1>
      <p className="mt-2 text-ink-soft">Sign in to pick up where you left off.</p>

      {reason === "expired" && (
        <div className="alert alert-info mt-6" role="status">
          Your sign-in ran out, so we signed you out to keep your account safe. Sign in again to continue.
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        <div>
          <label htmlFor="email" className="label">
            Email
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="field"
            placeholder="you@example.com"
            autoComplete="email"
            required
          />
        </div>

        <div>
          <label htmlFor="password" className="label">
            Password
          </label>
          <PasswordField id="password" value={password} onChange={setPassword} autoComplete="current-password" placeholder="Your password" />
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}
        {info && (
          <div className="alert alert-warn" role="status">
            {info}
          </div>
        )}

        <button type="submit" disabled={loading} className="btn btn-primary w-full py-3">
          {loading ? (
            <>
              <Spinner /> Signing in
            </>
          ) : (
            "Sign in"
          )}
        </button>
      </form>

      <div className="divider my-6">or</div>

      <button type="button" onClick={handleGoogle} disabled={googleLoading} className="btn btn-ghost w-full py-3">
        <GoogleIcon />
        {googleLoading ? "Opening Google" : "Continue with Google"}
      </button>

      <p className="mt-8 text-center text-sm text-ink-soft">
        New to Universe?{" "}
        <Link href="/signup" className="link">
          Create an account
        </Link>
      </p>
    </div>
  );
}
