"use client";

import Link from "next/link";
import { useSession } from "@/lib/auth-client";

export default function HeroActions() {
  const { data: session, isPending } = useSession();

  if (!isPending && session?.user) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/dashboard" className="btn btn-primary px-6 py-3">
          Open your dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Link href="/signup" className="btn btn-primary px-6 py-3">
        Create account
      </Link>
      <Link href="/login" className="btn btn-ghost px-6 py-3">
        Sign in
      </Link>
    </div>
  );
}
