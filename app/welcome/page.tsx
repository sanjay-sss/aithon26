import type { Metadata } from "next";
import Link from "next/link";
import { PRODUCT_NAME } from "./brand";
import { DoctorMock, PhoneEmergency, ReviewMock } from "./Mockups";
import Steps from "./Steps";

// Marketing page, before sign-in. Product only: no patient names, records or medicines (mockups are generic).
// All text lives in COPY so it is easy to translate later. No made-up testimonials, logos or prices.
// "Open the app" goes to /welcome/login (log in, or continue without an account).

const COPY = {
  nav: [
    { href: "#families", label: "For families" },
    { href: "#doctors", label: "For doctors" },
    { href: "#how", label: "How it works" },
    { href: "#privacy", label: "Privacy" },
  ],
  tryDemo: "Open the app",
  pill: "Built in Coimbatore · Tamil or English",
  headline: "Your family's medical records, ready before the emergency.",
  subline:
    "Collect paper records from every hospital and clinic. Get a checked, one-page summary for any visit. Share it with the doctor by QR.",
  tryDemoHero: "Open the app",
  reassure: "Works on any phone · Tamil or English · nothing shared without your consent",

  stats: [
    { value: "39.2%", text: "of chronic-disease outpatients left some or all records at home" },
    { value: "19.9%", text: "of the records patients brought were illegible" },
    { value: "32.8%", text: "covered diagnosis, medication, care advice and follow-up" },
    { value: "24 h", text: "how long a shared summary stays open, then it expires" },
  ],
  statSource: "First three: study of 513 chronic-disease outpatients in India (cited in the AIthon26 brief).",

  familiesEyebrow: "For families",
  familiesTitle: "Photograph the paper. Check it once. Done.",
  familiesText:
    "Prescriptions, lab reports, discharge summaries and pharmacy bills, printed or handwritten, English or Tamil. The AI reads them; you check every item before anything is used.",
  familiesPoints: [
    "One medicine list across every hospital, in generic names",
    "Brand names matched: the bill's brand and the prescription's generic count as one",
    "Spots what's missing: dose differences, tests asked for but never done, allergies never recorded",
    "Note what happened at home (a fall, a fever) with the date",
  ],

  doctorsEyebrow: "For doctors",
  doctorsTitle: "One page. Every fact traceable.",
  doctorsText:
    "The doctor scans a QR and gets an English, read-only summary for this visit. Tap any fact to see the hospital, the date and the line exactly as it was written.",
  doctorsPoints: [
    "Emergency puts allergies and blood thinners first",
    "Nothing from an unchecked record, ever",
    "Family reports are labelled as the family's words",
    "No login for the doctor; the link expires in 24 hours",
  ],

  langTitle: "Tamil or English, whichever the family prefers",
  langText:
    "Records stay as they were written. The family reads and asks in Tamil or English; the doctor always gets English. Every source line is kept exactly as written, Tamil included.",
  langPills: ["தமிழ்", "English", "Handwritten prescriptions", "Printed lab reports", "Pharmacy bills", "Discharge summaries"],

  compareTitle: "A bag of papers vs " + PRODUCT_NAME,
  compareLead: "The same records, at the same visit.",
  compare: [
    ["Current medicines", "Flip through every prescription and bill", "One list, generic names, newest dose"],
    ["Brand vs generic", "Guess that two names are the same tablet", "Matched, with both papers shown"],
    ["Dose differences", "Easy to miss", "Flagged, with both sources"],
    ["Tests the doctor asked for", "Remembered, or not", "Flagged if no report came after"],
    ["An allergy in a Tamil note", "Buried in the pile", "First on the Emergency page"],
    ["Showing the doctor", "Hand over the whole bag", "QR to one page, open for 24 hours"],
    ["Can the doctor check it?", "Only by reading everything", "Tap any fact to see its paper"],
  ],

  worriesEyebrow: "Common worries",
  worries: [
    { tag: "Accuracy", q: "“What if the AI reads it wrong?”", a: "You check every item before it is used. Unchecked records never reach a summary, the chat or a doctor." },
    { tag: "Advice", q: "“Will it tell us to stop a medicine?”", a: "Never. It shows what is recorded and turns gaps into questions to ask the doctor. The doctor decides." },
    { tag: "Privacy", q: "“Who sees our records?”", a: "Only the doctor you share with, only that visit's summary, only for 24 hours. Your photos are never shared." },
  ],

  howEyebrow: "How it works",
  howTitle: "Four steps, one page.",

  privacyEyebrow: "Privacy and consent",
  privacyTitle: "Your family's data, your choice.",
  privacy: [
    { t: "Consent first", d: "Nothing is shared until you tap Share on the consent screen." },
    { t: "Only what's needed", d: "The doctor gets the summary for that visit. Never the photos or the full file." },
    { t: "Links expire", d: "Each share stops working after 24 hours." },
    { t: "You check first", d: "Nothing the AI reads is used until you confirm it." },
  ],

  ctaTitle: "Be ready before the next visit.",
  ctaText: "Add a Tamil prescription, prepare an emergency summary and share it by QR, all in a few minutes.",
  footerCols: [
    { h: "Product", items: [["For families", "#families"], ["For doctors", "#doctors"], ["How it works", "#how"]] },
    { h: "Trust", items: [["Privacy and consent", "#privacy"], ["Common worries", "#worries"]] },
    { h: "App", items: [["Open the app", "/welcome/login"]] },
  ],
  footerDemo: "Organises your records; never diagnoses or advises. The doctor decides.",
  footerTeam: "AIthon26 · Team Tentellect · Coimbatore",
};

export const metadata: Metadata = {
  title: `${PRODUCT_NAME} – your family's medical records, ready before the emergency`,
  description: COPY.subline,
};

const serif = "font-[family-name:var(--font-welcome-serif)]";
const eyebrow = "text-xs font-semibold uppercase tracking-[0.14em] text-[var(--c-primary)]";
const h2 = `${serif} text-3xl font-semibold leading-tight text-balance md:text-4xl`;
const cta =
  "inline-flex min-h-12 items-center justify-center rounded-xl bg-[var(--c-primary)] px-6 py-3 text-base font-semibold text-white shadow-lg shadow-[var(--c-primary)]/20 hover:bg-[var(--c-dark)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--c-primary)]";
const wrap = "mx-auto max-w-6xl px-4";

export default function WelcomePage() {
  return (
    <>
      <header className="sticky top-0 z-10 border-b border-[var(--c-line)] bg-[var(--c-paper)]/90 backdrop-blur">
        <div className={`${wrap} flex items-center justify-between gap-3 py-3`}>
          <span className={`${serif} text-xl font-semibold text-[var(--c-dark)]`}>{PRODUCT_NAME}</span>
          <nav aria-label="Sections" className="hidden items-center gap-6 text-sm font-medium text-[var(--c-muted)] md:flex">
            {COPY.nav.map((n) => (
              <a key={n.href} href={n.href} className="hover:text-[var(--c-ink)]">
                {n.label}
              </a>
            ))}
          </nav>
          <Link href="/welcome/login" className="inline-flex min-h-11 items-center rounded-xl bg-[var(--c-primary)] px-5 text-sm font-semibold text-white hover:bg-[var(--c-dark)]">
            {COPY.tryDemo}
          </Link>
        </div>
      </header>

      <main>
        {/* 1. Hero: promise + the product itself */}
        <div className="relative isolate overflow-hidden">
          <HeroBackdrop />
          <section className={`${wrap} grid gap-12 py-12 md:grid-cols-[1.1fr_1fr] md:items-center md:py-20`}>
            <div className="flex flex-col gap-5">
              <span className="w-fit rounded-full border border-[var(--c-primary)]/20 bg-[var(--c-tint)] px-3 py-1 text-xs font-semibold text-[var(--c-dark)]">
                ✦ {COPY.pill}
              </span>
              <h1 className={`${serif} text-4xl font-semibold leading-[1.08] text-balance md:text-6xl`}>{COPY.headline}</h1>
              <p className="max-w-prose text-lg text-[var(--c-muted)]">{COPY.subline}</p>
              <div className="flex flex-col gap-2">
                <Link href="/welcome/login" className={`${cta} w-fit`}>
                  {COPY.tryDemoHero} →
                </Link>
                <p className="text-sm text-[var(--c-muted)]">{COPY.reassure}</p>
              </div>
            </div>
            <PhoneEmergency />
          </section>
        </div>

        {/* 2. Stats row: the problem in numbers */}
        <section className="border-y border-[var(--c-line)] bg-[var(--c-ivory)]">
          <div className={`${wrap} py-10`}>
            <dl className="grid grid-cols-2 gap-6 md:grid-cols-4">
              {COPY.stats.map((s) => (
                <div key={s.value}>
                  <dt className={`${serif} text-4xl font-semibold text-[var(--c-primary)] md:text-5xl`}>{s.value}</dt>
                  <dd className="mt-1 text-sm leading-snug text-[var(--c-muted)]">{s.text}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-6 text-xs text-[var(--c-muted)]">{COPY.statSource}</p>
          </div>
        </section>

        {/* 3. For families: text + review mockup */}
        <Split id="families" eyebrowText={COPY.familiesEyebrow} title={COPY.familiesTitle} text={COPY.familiesText} points={COPY.familiesPoints} art={<ReviewMock />} />

        {/* 4. For doctors: mirrored */}
        <div className="bg-[var(--c-ivory)]">
          <Split id="doctors" flip eyebrowText={COPY.doctorsEyebrow} title={COPY.doctorsTitle} text={COPY.doctorsText} points={COPY.doctorsPoints} art={<DoctorMock />} />
        </div>

        {/* 5. Language */}
        <section className={`${wrap} flex flex-col items-center gap-5 py-16 text-center`}>
          <h2 className={`${h2} max-w-3xl`}>{COPY.langTitle}</h2>
          <p className="max-w-2xl text-[var(--c-muted)]">{COPY.langText}</p>
          <ul className="flex max-w-3xl flex-wrap justify-center gap-2">
            {COPY.langPills.map((p, i) => (
              <li key={p} className={`rounded-full border px-4 py-2 text-sm font-medium ${i < 2 ? "border-[var(--c-primary)]/30 bg-[var(--c-tint)] text-[var(--c-dark)]" : "border-[var(--c-line)] bg-white"}`}>
                {p}
              </li>
            ))}
          </ul>
        </section>

        {/* 6. Comparison */}
        <section className="border-y border-[var(--c-line)] bg-[var(--c-ivory)]">
          <div className={`${wrap} flex flex-col gap-6 py-16`}>
            <div className="flex flex-col gap-2">
              <h2 className={h2}>{COPY.compareTitle}</h2>
              <p className="text-[var(--c-muted)]">{COPY.compareLead}</p>
            </div>
            <div className="overflow-hidden rounded-2xl border border-[var(--c-line)] bg-white">
              <div className="hidden grid-cols-[1fr_1.2fr_1.2fr] bg-[var(--c-paper)] px-5 py-3 text-xs font-semibold uppercase tracking-wide text-[var(--c-muted)] md:grid">
                <span />
                <span>A bag of papers</span>
                <span className="text-[var(--c-primary)]">{PRODUCT_NAME}</span>
              </div>
              <ul className="divide-y divide-[var(--c-line)]">
                {COPY.compare.map(([what, paper, app]) => (
                  <li key={what} className="grid gap-1 px-5 py-4 md:grid-cols-[1fr_1.2fr_1.2fr] md:gap-4">
                    <span className="font-semibold">{what}</span>
                    <span className="text-sm text-[var(--c-muted)]">
                      <span className="mr-1 md:hidden">Paper:</span>
                      {paper}
                    </span>
                    <span className="flex items-start gap-2 text-sm font-medium">
                      <span aria-hidden className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-[var(--c-ok-soft)] text-[10px] text-[var(--c-ok)]">✓</span>
                      {app}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* 7. Worries */}
        <section id="worries" className={`${wrap} flex scroll-mt-20 flex-col gap-8 py-16`}>
          <div className="flex flex-col items-center gap-2 text-center">
            <span className={eyebrow}>{COPY.worriesEyebrow}</span>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {COPY.worries.map((w) => (
              <div key={w.tag} className="flex flex-col gap-3 rounded-2xl border border-[var(--c-line)] bg-white p-6">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--c-muted)]">{w.tag}</span>
                <h3 className={`${serif} text-xl font-semibold leading-snug`}>{w.q}</h3>
                <p className="text-sm leading-relaxed text-[var(--c-muted)]">{w.a}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 8. How it works */}
        <section id="how" className="scroll-mt-20 border-y border-[var(--c-line)] bg-[var(--c-tint)]">
          <div className={`${wrap} flex flex-col gap-10 py-16`}>
            <div className="flex flex-col items-center gap-2 text-center">
              <span className={eyebrow}>{COPY.howEyebrow}</span>
              <h2 className={h2}>{COPY.howTitle}</h2>
            </div>
            <Steps />
          </div>
        </section>

        {/* 9. Privacy */}
        <section id="privacy" className={`${wrap} flex scroll-mt-20 flex-col gap-8 py-16`}>
          <div className="flex flex-col gap-2">
            <span className={eyebrow}>{COPY.privacyEyebrow}</span>
            <h2 className={h2}>{COPY.privacyTitle}</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {COPY.privacy.map((p) => (
              <div key={p.t} className="rounded-2xl border border-[var(--c-line)] bg-white p-5">
                <h3 className="font-semibold">{p.t}</h3>
                <p className="mt-1 text-sm text-[var(--c-muted)]">{p.d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 10. Final CTA band */}
        <section className={`${wrap} pb-16`}>
          <div className="relative overflow-hidden rounded-3xl bg-[var(--c-ink)] px-6 py-12 text-center text-white md:px-12">
            <div aria-hidden className="absolute -right-16 -top-16 size-64 rounded-full bg-[var(--c-primary)]/30 blur-3xl" />
            <div aria-hidden className="absolute -bottom-20 -left-10 size-56 rounded-full bg-[var(--c-primary)]/20 blur-3xl" />
            <h2 className={`${serif} relative text-3xl font-semibold md:text-4xl`}>{COPY.ctaTitle}</h2>
            <p className="relative mx-auto mt-3 max-w-xl text-white/75">{COPY.ctaText}</p>
            <Link href="/welcome/login" className={`${cta} relative mt-6`}>
              {COPY.tryDemo} →
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--c-line)] bg-[var(--c-ivory)]">
        <div className={`${wrap} grid grid-cols-3 gap-8 py-10 md:grid-cols-[1.5fr_1fr_1fr_1fr]`}>
          <div className="col-span-3 md:col-span-1">
            <p className={`${serif} text-xl font-semibold text-[var(--c-dark)]`}>{PRODUCT_NAME}</p>
            <p className="mt-2 max-w-xs text-sm text-[var(--c-muted)]">{COPY.headline}</p>
          </div>
          {COPY.footerCols.map((c) => (
            <div key={c.h}>
              <p className="text-sm font-semibold">{c.h}</p>
              <ul className="mt-2 flex flex-col gap-1.5 text-sm text-[var(--c-muted)]">
                {c.items.map(([label, href]) => (
                  <li key={label}>
                    <a href={href} className="hover:text-[var(--c-ink)]">
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="border-t border-[var(--c-line)]">
          <div className={`${wrap} flex flex-col gap-1 py-5 text-xs text-[var(--c-muted)] sm:flex-row sm:justify-between`}>
            <p>{COPY.footerDemo}</p>
            <p>{COPY.footerTeam}</p>
          </div>
        </div>
      </footer>
    </>
  );
}

/** A feature section: text and bullet points on one side, a product mockup on the other. */
function Split({
  id,
  eyebrowText,
  title,
  text,
  points,
  art,
  flip,
}: {
  id: string;
  eyebrowText: string;
  title: string;
  text: string;
  points: string[];
  art: React.ReactNode;
  flip?: boolean;
}) {
  return (
    <section id={id} className={`${wrap} grid scroll-mt-20 gap-10 py-16 md:grid-cols-2 md:items-center`}>
      <div className={`flex flex-col gap-4 ${flip ? "md:order-2" : ""}`}>
        <span className={eyebrow}>{eyebrowText}</span>
        <h2 className={h2}>{title}</h2>
        <p className="text-lg text-[var(--c-muted)]">{text}</p>
        <ul className="flex flex-col gap-2.5">
          {points.map((p) => (
            <li key={p} className="flex items-start gap-3">
              <span aria-hidden className="mt-1 grid size-5 shrink-0 place-items-center rounded-full bg-[var(--c-tint)] text-[11px] font-bold text-[var(--c-primary)]">✓</span>
              <span>{p}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className={flip ? "md:order-1" : ""}>{art}</div>
    </section>
  );
}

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

