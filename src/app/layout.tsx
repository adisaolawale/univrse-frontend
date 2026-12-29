import type { Metadata } from "next";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/onest";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import AuthProvider from "@/components/AuthProvider";
import Header from "@/components/Header";

export const metadata: Metadata = {
  title: { default: "Universe", template: "%s | Universe" },
  description: "Your Universe account. Sign in once and stay signed in.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="flex min-h-dvh flex-col">
        <AuthProvider>
          <Header />
          <main className="flex-1">{children}</main>
          <footer className="border-t border-line bg-paper py-6 text-center text-sm text-ink-dim">
            Universe &copy; {new Date().getFullYear()}
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
