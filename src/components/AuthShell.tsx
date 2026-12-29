import OrbitArt from "./OrbitArt";

/**
 * Sign-in and sign-up share one layout: the form on the left of a pale page,
 * the orbit on a midnight panel on the right (hidden on phones, where the form comes first).
 */
export default function AuthShell({
  heading,
  body,
  children,
}: {
  heading: string;
  body: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-[calc(100dvh-4rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="flex items-center justify-center px-4 py-10 sm:px-8">{children}</div>

      <aside className="relative hidden overflow-hidden bg-ink lg:block" aria-hidden="false">
        <div className="absolute inset-0 flex items-center justify-center">
          <OrbitArt className="h-[130%] w-[130%] max-w-none translate-x-[8%] translate-y-[4%] opacity-95" />
        </div>
        <div className="relative z-10 max-w-md p-12 xl:p-16">
          <h2 className="text-4xl font-bold leading-[1.05] text-white xl:text-5xl">{heading}</h2>
          <p className="mt-4 text-base leading-relaxed text-[#b9c3e8]">{body}</p>
        </div>
      </aside>
    </div>
  );
}
