"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { authClient, useSession } from "@/lib/auth-client";
import { onAuthEvent, startKeepAlive } from "@/lib/token-refresh";
import { PROTECTED_PATHS } from "@/lib/config";

const isProtected = (path: string) => PROTECTED_PATHS.some((p) => path === p || path.startsWith(`${p}/`));

/**
 * Keeps the person signed in while the app is open, and reacts when the sign-in is lost.
 * Mounted once, in the root layout.
 */
export default function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, refetch } = useSession();
  const signedIn = Boolean(session?.user);
  // Always redirect to login if the current page is protected and the person is not signed in
  // Always read the current page inside the event handler, without re-subscribing on every navigation
  const pathRef = useRef(pathname);
  useEffect(() => {
    pathRef.current = pathname;
  }, [pathname]);

  // Renew in the background for as long as somebody is signed in
  useEffect(() => {
    if (!signedIn) return;
    return startKeepAlive();
  }, [signedIn]);

  // The sign-in was lost: the refresh was refused here, or the person signed out in another tab
  useEffect(() => {
    return onAuthEvent((event) => {
      if (event.type !== "lost") return;
      if (event.reason === "expired") {
        // Clear Better Auth's own cookie too, so the header and the API agree that nobody is signed in
        authClient.signOut().catch(() => {}).finally(() => void refetch());
      } else {
        void refetch();
      }
      if (isProtected(pathRef.current)) {
        router.replace(`/login?reason=${event.reason}`);
      }
    });
  }, [router, refetch]);

  return <>{children}</>;
}
