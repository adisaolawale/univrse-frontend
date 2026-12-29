import type { Metadata } from "next";
import AuthShell from "@/components/AuthShell";
import SignupForm from "@/components/SignupForm";

export const metadata: Metadata = { title: "Create account" };

export default function SignupPage() {
  return (
    <AuthShell
      heading="Your place in Universe starts here."
      body="Create an account with your email. Once you're verified, you sign in one time and stay signed in."
    >
      <SignupForm />
    </AuthShell>
  );
}
