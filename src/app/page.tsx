import HeroActions from "@/components/HeroActions";
import OrbitArt from "@/components/OrbitArt";

const steps = [
  {
    title: "You sign in",
    text: "With your email or with Google. Your browser is handed a short-lived pass and a longer-lived renewal key. Page scripts can't read either one.",
  },
  {
    title: "The pass runs out",
    text: "Passes are short on purpose, so a stolen one is useless quickly. Universe notices when yours is about to expire, or already has.",
  },
  {
    title: "A new pass arrives",
    text: "The renewal key is swapped for a fresh pass and a fresh key. The old key stops working the moment it's used.",
  },
  {
    title: "You carry on",
    text: "Nothing reloads and nothing is lost. Come back within a few weeks and you're still signed in.",
  },
];

export default function HomePage() {
  return (
    <div>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1.1fr_0.9fr] lg:py-24">
        <div>
          <h1 className="text-5xl font-extrabold leading-[0.98] sm:text-6xl lg:text-7xl">
            Sign in once.
            <br />
            Stay signed in.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-soft">
            Universe renews your sign-in quietly in the background, so you never get sent back to the login page in the
            middle of something.
          </p>
          <div className="mt-9">
            <HeroActions />
          </div>
        </div>

        <div className="mx-auto w-full max-w-md overflow-hidden rounded-[2rem] bg-ink p-2 sm:max-w-lg lg:max-w-none">
          <OrbitArt className="h-auto w-full" />
        </div>
      </section>

      <section className="border-t border-line bg-paper">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <h2 className="max-w-xl text-3xl font-bold sm:text-4xl">What happens while you&apos;re signed in</h2>

          <ol className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, i) => (
              <li key={step.title} className="relative border-t-2 border-ink pt-5">
                <span className="font-display text-sm font-bold text-brand">Step {i + 1}</span>
                <h3 className="mt-1 text-xl font-bold">{step.title}</h3>
                <p className="mt-2 text-[0.95rem] leading-relaxed text-ink-soft">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  );
}
