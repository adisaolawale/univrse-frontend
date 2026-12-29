import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 sm:px-6">
      <h1 className="text-5xl font-bold">That page isn&apos;t here.</h1>
      <p className="mt-4 text-ink-soft">The link may be old, or the address may have a typo.</p>
      <Link href="/" className="btn btn-primary mt-8">
        Back to home
      </Link>
    </div>
  );
}
