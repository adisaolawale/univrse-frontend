"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut, useSession } from "@/lib/auth-client";
import Logo from "./Logo";

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, isPending } = useSession();
  const signedIn = Boolean(session?.user);

  const handleSignOut = async () => {
    await signOut();
    router.replace("/login");
    router.refresh();
  };

  const linkClass = (href: string) =>
    `rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
      pathname === href ? "text-ink" : "text-ink-soft hover:text-ink"
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" aria-label="Universe home" style={{ "--logo-gap": "#fff" } as React.CSSProperties}>
          <Logo />
        </Link>

        <nav aria-label="Main" className="flex items-center gap-1 sm:gap-2">
          {isPending ? null : signedIn ? (
            <>
              <Link href="/dashboard" className={linkClass("/dashboard")}>
                Dashboard
              </Link>
              <button onClick={handleSignOut} className="btn btn-ghost btn-sm">
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className={linkClass("/login")}>
                Sign in
              </Link>
              <Link href="/signup" className="btn btn-primary btn-sm">
                Create account
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
