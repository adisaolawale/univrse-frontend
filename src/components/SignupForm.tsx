"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signUp } from "@/lib/auth-client";
import { markSignedIn } from "@/lib/token-refresh";
import { verificationCallbackUrl } from "@/lib/config";
import { Spinner } from "./icons";
import PasswordField from "./PasswordField";

export default function SignupForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);
    try {
      const { data, error: err } = await signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
        // After the link in the email is clicked, come back to THIS site, not a fixed one
        callbackURL: verificationCallbackUrl(),
      });

      if (err) {
        const code = (err as any)?.code || "";
        if (code === "USER_ALREADY_EXISTS") {
          setError(err.message || "This email already has an account. Sign in instead.");
        } else {
          setError(err.message || "Sign up failed. Please try again.");
        }
        return;
      }

      setSuccess(
        "Account created. We sent a verification link to your email. Open it to verify, then sign in."
      );

      // The API signs you in straight away when it returns a token
      if (data?.user && ((data as any)?.token || (data as any)?.accessToken)) {
        markSignedIn();
        router.push("/dashboard");
      }
    } catch (e: any) {
      setError(e?.message || "Can't reach Universe. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-[26rem]">
      <h1 className="text-4xl font-bold">Create your account</h1>
      <p className="mt-2 text-ink-soft">It takes a minute. We&apos;ll email you a link to verify your address.</p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        <div>
          <label htmlFor="name" className="label">
            Name
          </label>
          <input
            id="name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="field"
            placeholder="Your full name"
            autoComplete="name"
            required
          />
        </div>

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
          <PasswordField
            id="password"
            value={password}
            onChange={setPassword}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            minLength={8}
            maxLength={72}
          />
          <p className="hint">Use 8 to 72 characters.</p>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}
        {success && (
          <div className="alert alert-ok" role="status">
            {success}
          </div>
        )}

        <button type="submit" disabled={loading} className="btn btn-primary w-full py-3">
          {loading ? (
            <>
              <Spinner /> Creating account
            </>
          ) : (
            "Create account"
          )}
        </button>
      </form>

      <p className="mt-8 text-center text-sm text-ink-soft">
        Already have an account?{" "}
        <Link href="/login" className="link">
          Sign in
        </Link>
      </p>
    </div>
  );
}
