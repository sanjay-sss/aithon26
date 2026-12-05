import type { Metadata } from "next";
import Link from "next/link";
import { PRODUCT_NAME } from "./brand";
import Steps from "./Steps";

// Marketing page, before sign-in. Product only: no patient names, records or medicines.
// All text lives in COPY so it is easy to translate later.
// Flow: this page -> Log in (or "Continue to the demo" on the login page) -> the app. Logged-out visitors to the app land here.

const COPY = {
  tryDemo: "Try the demo",
  tryDemoHero: "Try the demo (synthetic data)",
  logIn: "Log in",
  headline: "Your family's medical records, ready before the emergency.",
  subline:
    "Collect paper records from every hospital and clinic. Get a checked summary for any visit. Share it with the doctor by QR – in Tamil or English.",
  problemEyebrow: "The problem",
  problemTitle: "Records are scattered, and they don't make it to the visit.",
  stats: [
    { value: "39.2%", text: "of chronic-disease outpatients left some or all previous records at home." },
    { value: "19.9%", text: "of the records patients brought were illegible." },
    { value: "32.8%", text: "covered diagnosis, medication, care advice and follow-up." },
  ],
  statSource: "Source: study of 513 chronic-disease outpatients in India (cited in the AIthon26 brief).",
  whyEyebrow: "Why families use it",
  whyTitle: "Clear enough to trust.",
  why: [
    { title: "Every fact can be checked.", text: "Each medicine, test and allergy links back to the paper it came from.", tone: "source" },
    { title: "The right history for each visit.", text: "Emergency, new specialist or follow-up.", tone: "primary" },
    { title: "Spots what's missing.", text: "Dose mismatches, tests asked for but never done, allergies never recorded.", tone: "check" },
  ],
  howEyebrow: "How it works",
  howTitle: "Four steps, one page.",
  privacyTitle: "Your family's data, your choice.",
  privacy:
    "Nothing is shared without your consent. Doctors see only the summary for that visit – never your photos. The app never advises on medicines.",
  forTitle: "Who it's for",
  forText:
    "Built in Coimbatore for caregivers managing a loved one's care across many hospitals, clinics and labs – in Tamil or English.",
  finalNote: "Accounts and secure sign-in are coming next.",
  footerDemo: "Demo with synthetic data. Not a real patient.",
  footerTeam: "AIthon26 · Team Tentellect",
};

export const metadata: Metadata = {
  title: `${PRODUCT_NAME} – your family's medical records, ready before the emergency (demo)`,
  description: COPY.subline,
};

const eyebrow = "text-xs font-semibold uppercase tracking-[0.14em] text-[var(--c-primary)]";
const h2 = "font-[family-name:var(--font-welcome-serif)] text-3xl font-semibold leading-tight text-balance md:text-4xl";
const cta =
  "inline-flex min-h-12 items-center justify-center rounded-xl bg-[var(--c-primary)] px-6 py-3 text-base font-semibold text-white hover:bg-[var(--c-dark)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--c-primary)]";

const TONE = {
  source: { bg: "var(--c-source-soft)", fg: "var(--c-source)" },
  primary: { bg: "var(--c-tint)", fg: "var(--c-primary)" },
  check: { bg: "var(--c-check-soft)", fg: "var(--c-check)" },
} as const;
type Tone = keyof typeof TONE;

export default function WelcomePage() {
  return (
    <>
      <header className="sticky top-0 z-10 border-b border-[var(--c-line)] bg-[var(--c-paper)]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <span className="font-[family-name:var(--font-welcome-serif)] text-xl font-semibold text-[var(--c-dark)]">
            {PRODUCT_NAME}
          </span>
          <div className="flex items-center gap-2">
            <Link href="/welcome/login" className="inline-flex min-h-11 items-center rounded-xl bg-[var(--c-primary)] px-5 text-sm font-semibold text-white hover:bg-[var(--c-dark)]">
              {COPY.logIn}
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <div className="relative isolate overflow-hidden">
        <HeroBackdrop />
        <section className="mx-auto grid max-w-6xl gap-10 px-4 py-14 md:grid-cols-2 md:items-center md:py-24">
          <div className="flex flex-col gap-5">
            <h1 className="font-[family-name:var(--font-welcome-serif)] text-4xl font-semibold leading-[1.1] text-balance md:text-6xl">
              {COPY.headline}
            </h1>
            <p className="max-w-prose text-lg text-[var(--c-muted)]">{COPY.subline}</p>
            <div>
              <Link href="/welcome/login" className={cta}>
                {COPY.tryDemoHero}
              </Link>
            </div>
          </div>
          <PileToPage />
        </section>
        </div>

        {/* Problem */}
        <section className="border-y border-[var(--c-line)] bg-[var(--c-ivory)]">
          <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-14">
            <div className="flex flex-col gap-2">
              <span className={eyebrow}>{COPY.problemEyebrow}</span>
              <h2 className={`${h2} max-w-2xl`}>{COPY.problemTitle}</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              {COPY.stats.map((s) => (
                <div key={s.value} className="flex flex-col gap-2 rounded-2xl border border-[var(--c-line)] bg-[var(--c-paper)] p-6">
                  <p className="font-[family-name:var(--font-welcome-serif)] text-5xl font-semibold text-[var(--c-primary)]">{s.value}</p>
                  <p className="text-sm text-[var(--c-muted)]">{s.text}</p>
                </div>
              ))}
            </div>
            <p className="text-xs text-[var(--c-muted)]">{COPY.statSource}</p>
          </div>
        </section>

        {/* Why */}
        <section className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-14">
          <div className="flex flex-col items-center gap-2 text-center">
            <span className={eyebrow}>{COPY.whyEyebrow}</span>
            <h2 className={h2}>{COPY.whyTitle}</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {COPY.why.map((w) => (
              <div key={w.title} className="flex flex-col gap-3 rounded-2xl border border-[var(--c-line)] bg-white p-6">
                <span
                  className="h-10 w-10 rounded-xl"
                  style={{ background: TONE[w.tone as Tone].bg, boxShadow: `inset 0 0 0 2px ${TONE[w.tone as Tone].fg}` }}
                  aria-hidden="true"
                />
                <h3 className="font-[family-name:var(--font-welcome-serif)] text-xl font-semibold">{w.title}</h3>
                <p className="text-sm text-[var(--c-muted)]">{w.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How it works: a real sequence, so numbered and illustrated */}
        <section className="border-y border-[var(--c-line)] bg-[var(--c-tint)]">
          <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-14">
            <div className="flex flex-col items-center gap-2 text-center">
              <span className={eyebrow}>{COPY.howEyebrow}</span>
              <h2 className={h2}>{COPY.howTitle}</h2>
            </div>
            <Steps />
          </div>
        </section>

        {/* Privacy */}
        <section className="mx-auto max-w-6xl px-4 py-14">
          <div className="flex flex-col gap-3 rounded-2xl border border-[var(--c-line)] bg-white p-6 md:p-10">
            <h2 className={h2}>{COPY.privacyTitle}</h2>
            <p className="max-w-prose text-lg text-[var(--c-muted)]">{COPY.privacy}</p>
          </div>
        </section>

        {/* Who it's for + final call to action */}
        <section className="border-t border-[var(--c-line)] bg-[var(--c-ivory)]">
          <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-14 md:flex-row md:items-center md:justify-between">
            <div className="flex max-w-xl flex-col gap-2">
              <h2 className="font-[family-name:var(--font-welcome-serif)] text-2xl font-semibold">{COPY.forTitle}</h2>
              <p className="text-[var(--c-muted)]">{COPY.forText}</p>
            </div>
            <div className="flex flex-col gap-2">
              <Link href="/welcome/login" className={cta}>
                {COPY.tryDemo}
              </Link>
              <p className="text-sm text-[var(--c-muted)]">{COPY.finalNote}</p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--c-line)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-6 text-sm text-[var(--c-muted)] sm:flex-row sm:justify-between">
          <p>{COPY.footerDemo}</p>
          <p>{COPY.footerTeam}</p>
        </div>
      </footer>
    </>
  );
}

/** "A pile of papers → one clean page", drawn with plain cards. No patient details. */
/**
 * Hero background, drawn in code (no image download): a kolam-style dot grid that fades out,
 * a soft saffron glow behind the illustration and two thin rings. Decorative only.
 */
function HeroBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      <div
        className="absolute inset-0 opacity-70"
        style={{
          backgroundImage: "radial-gradient(var(--c-line) 1.3px, transparent 1.4px)",
          backgroundSize: "22px 22px",
          maskImage: "radial-gradient(ellipse 80% 70% at 70% 40%, #000 30%, transparent 75%)",
          WebkitMaskImage: "radial-gradient(ellipse 80% 70% at 70% 40%, #000 30%, transparent 75%)",
        }}
      />
      <div className="absolute -right-24 top-6 size-[34rem] rounded-full bg-[radial-gradient(circle,var(--c-tint)_0%,transparent_65%)] md:right-0" />
      <div className="absolute -right-10 top-24 size-[26rem] rounded-full border border-[var(--c-primary)]/10 md:right-16" />
      <div className="absolute right-6 top-44 size-[16rem] rounded-full border border-dashed border-[var(--c-primary)]/15 md:right-36" />
      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-[var(--c-paper)]" />
    </div>
  );
}

function PileToPage() {
  const sheets = ["Hospital A", "Clinic B", "Lab C", "Pharmacy D"];
  return (
    <div className="flex items-center justify-center gap-4 sm:gap-6" aria-hidden="true">
      <div className="relative h-44 w-32 sm:h-52 sm:w-40">
        {sheets.map((label, i) => (
          <div
            key={label}
            className="absolute flex h-36 w-28 flex-col gap-2 rounded-md border border-[var(--c-line)] bg-white p-3 shadow-sm sm:h-44 sm:w-36"
            style={{ left: i * 8, top: i * 10, transform: `rotate(${(i - 1.5) * 5}deg)` }}
          >
            <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--c-muted)]">{label}</span>
            <span className="h-1.5 w-full rounded bg-[var(--c-line)]" />
            <span className="h-1.5 w-4/5 rounded bg-[var(--c-line)]" />
            <span className="h-1.5 w-3/5 rounded bg-[var(--c-line)]" />
          </div>
        ))}
      </div>
      <span className="text-3xl text-[var(--c-primary)]">→</span>
      <div className="flex h-44 w-32 flex-col gap-2 rounded-md border-2 border-[var(--c-primary)] bg-white p-3 shadow-md sm:h-52 sm:w-40">
        <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--c-primary)]">One page</span>
        <span className="h-2 w-full rounded bg-[var(--c-tint)]" />
        <span className="h-2 w-5/6 rounded bg-[var(--c-tint)]" />
        <span className="mt-1 h-2 w-full rounded bg-[var(--c-tint)]" />
        <span className="h-2 w-2/3 rounded bg-[var(--c-tint)]" />
        <span className="mt-auto rounded bg-[var(--c-source-soft)] px-2 py-1 text-[10px] font-semibold text-[var(--c-source)]">Sample screen</span>
      </div>
    </div>
  );
}
