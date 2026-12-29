import type { Metadata } from "next";
import AuthStatus from "@/components/AuthStatus";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="text-4xl font-bold">Dashboard</h1>
      <p className="mt-2 mb-8 max-w-xl text-ink-soft">
        Your account, how your sign-in is being kept alive, and what the API says about you.
      </p>
      <AuthStatus />
    </div>
  );
}
