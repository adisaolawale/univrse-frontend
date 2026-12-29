import type { Metadata } from "next";
import AuthShell from "@/components/AuthShell";
import LoginForm from "@/components/LoginForm";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ reason?: string }> }) {
  const { reason } = await searchParams;
  return (
    <AuthShell
      heading="Pick up where you left off."
      body="Your sign-in renews itself while you use Universe, so you stay in until you choose to leave."
    >
      <LoginForm reason={reason} />
    </AuthShell>
  );
}
