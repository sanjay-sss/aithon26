// Doctor view: read-only, English, reads ONLY the share snapshot via get_share.
// Not a caregiver screen, so it does not use lib/strings.ts.
import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { Cited, fmtDate } from "@/components/ui/Cited";
import { SectionCard } from "@/components/ui/Card";
import { FamilyEventList } from "@/components/ui/FamilyEventList";
import { MOCK_RECORDS, MOCK_SUMMARY } from "@/lib/mock";
import { PATIENT } from "@/lib/patient";
import { getShare } from "@/lib/api-client";
import type { SharedSnapshot, Summary, SummaryMedicine, VisitType } from "@/lib/types";

export const metadata: Metadata = {
  title: "Patient summary (synthetic demo)",
  robots: { index: false, follow: false },
};

const FOOTER = "Recorded facts from the documents listed. For the treating doctor to interpret.";
const BANNER = "SYNTHETIC DEMO DATA – not a real patient";
const VISIT_LABEL: Record<VisitType, string> = {
  new_specialist: "New specialist visit",
  emergency: "Emergency",
  follow_up: "Follow-up visit",
};

type Load = { status: "ok"; share: NonNullable<SharedSnapshot> } | { status: "expired" } | { status: "error" };

async function load(code: string): Promise<Load> {
  // Dev-only previews so the page can be checked before /api/share works.
  if (process.env.NODE_ENV !== "production" && code.startsWith("demo")) {
    const emergency = code === "demo-emergency";
    const summary: Summary = emergency
      ? {
          ...MOCK_SUMMARY,
          visit_type: "emergency",
          allergies: [
            {
              name: "Penicillin (rash)",
              record_id: MOCK_RECORDS[5].id,
              provider: MOCK_RECORDS[5].provider,
              record_date: MOCK_RECORDS[5].record_date,
              source_text: "பென்சிலின் ஒவ்வாமை (Penicillin allergy — rash)",
            },
          ],
          gaps: MOCK_SUMMARY.gaps.filter((g) => g.kind !== "no_allergy_recorded"),
          family_events: [{ event_date: "2026-12-04", text: "Fell in the bathroom this morning, small cut on the forehead. Seemed a little confused for a few minutes." }],
        }
      : MOCK_SUMMARY;
    return {
      status: "ok",
      share: { visit_type: summary.visit_type, summary, expires_at: new Date(Date.now() + 24 * 3600 * 1000).toISOString() },
    };
  }
  try {
    const data = await getShare(code);
    return data ? { status: "ok", share: data } : { status: "expired" }; // null = unknown or past expires_at
  } catch {
    return { status: "error" };
  }
}

export default function DoctorView({ params }: PageProps<"/d/[code]">) {
  // The banner is static so it is always on screen; the data streams in behind it.
  return (
    <div className="-mx-4 -mt-5 lg:-mx-8 lg:-mt-8">
      {/* No opening animation here: a clinician opening a shared link should see the summary at once. */}
      <style>{".splash{display:none}"}</style>
      <div className="sticky top-0 z-10 border-b border-notice-ink/20 bg-notice px-4 py-2 text-center text-sm font-semibold text-notice-ink">
        {BANNER}
      </div>
      <div className="px-4 py-6">
        <Suspense fallback={<p className="text-sm text-muted">Loading summary…</p>}>
          <Body params={params} />
        </Suspense>
      </div>
    </div>
  );
}

async function Body({ params }: { params: PageProps<"/d/[code]">["params"] }) {
  await connection();
  const { code } = await params;
  const result = await load(code);
  return result.status === "ok" ? <SummaryView share={result.share} /> : <Message status={result.status} />;
}

function Message({ status }: { status: "expired" | "error" }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-6 text-center">
      <h1 className="text-xl font-semibold">{status === "expired" ? "Link expired" : "Could not load this summary"}</h1>
      <p className="mt-2 text-sm text-muted">
        {status === "expired"
          ? "Shares last 24 hours. Please ask the family to create a new link."
          : "Please check your connection and scan the QR code again."}
      </p>
    </div>
  );
}

/* ---------- formatting ---------- */

const dateTimeFmt = new Intl.DateTimeFormat("en-IN", {
  day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata",
});

function fmtExpiry(iso: string) {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dateTimeFmt.format(dt).replace(/\b(am|pm)\b/, (m) => m.toUpperCase()) + " IST";
}

function medLabel(m: SummaryMedicine) {
  return `${m.generic}${m.dose ? ` ${m.dose}` : ""}${m.frequency ? ` · ${m.frequency}` : ""}`;
}

function MedicineRow({ m }: { m: SummaryMedicine }) {
  const asWritten = m.name.trim().toLowerCase() !== m.generic.trim().toLowerCase() ? `As written: ${m.name}` : undefined;
  return <Cited source={m} label={medLabel(m)} sub={asWritten} />;
}

/* ---------- page body ---------- */

function SummaryView({ share }: { share: NonNullable<SharedSnapshot> }) {
  const s = share.summary;
  const emergency = share.visit_type === "emergency";
  const thinners = s.medicines.filter((m) => m.high_attention);

  const gaps = s.gaps.length > 0 && (
    <SectionCard title="Gaps found in the records" key="gaps">
      {s.gaps.map((g, i) => (
        <div key={i} className="rounded-lg bg-check-soft p-3 text-check">
          <p className="text-sm">{g.message}</p>
          <div className="mt-2 flex flex-col gap-1">
            {g.kind === "dose_mismatch" && (
              <>
                <Cited source={g.prescribed} label={`${g.prescribed.generic} ${g.prescribed.dose}`} />
                <Cited source={g.later} label={`${g.later.name} ${g.later.dose}`} />
              </>
            )}
            {g.kind === "missing_follow_up_test" && <Cited source={g.follow_up} label={g.follow_up.text} />}
          </div>
        </div>
      ))}
    </SectionCard>
  );

  const allergies = (
    <SectionCard title="Allergies" key="allergies">
      {s.allergies.length === 0 ? (
        <p className="text-sm text-muted">No allergy recorded in any checked record.</p>
      ) : (
        s.allergies.map((a, i) => <Cited key={i} source={a} label={a.name} />)
      )}
    </SectionCard>
  );

  // Emergency: blood thinners/insulin get their own section, so "Other current medicines"
  // leaves them out and nothing is listed twice (C16).
  const showThinners = emergency && thinners.length > 0;
  const thinnersBlock = showThinners && (
    <SectionCard title="Blood thinners and insulin on record" key="thinners">
      {thinners.map((m, i) => <MedicineRow key={i} m={m} />)}
    </SectionCard>
  );

  const rest = showThinners ? s.medicines.filter((m) => !m.high_attention) : s.medicines;
  const medicines = (showThinners && rest.length === 0) ? false : (
    <SectionCard title={showThinners ? "Other current medicines" : "Medicines"} key="medicines">
      {rest.length === 0 && <p className="text-sm text-muted">None on record.</p>}
      {rest.map((m, i) => <MedicineRow key={i} m={m} />)}
    </SectionCard>
  );

  const needsChecking = s.needs_checking.length > 0 && (
    <SectionCard title="Needs checking" key="needs">
      {s.needs_checking.map((m, i) => (
        <Cited key={i} source={m} label={`${m.name}${m.dose ? ` ${m.dose}` : ""}`} sub="Generic name not confirmed" />
      ))}
    </SectionCard>
  );

  const conditions = s.conditions.length > 0 && (
    <SectionCard title="Conditions" key="conditions">
      {s.conditions.map((c, i) => <Cited key={i} source={c} label={c.name} />)}
    </SectionCard>
  );

  const discharge = s.last_discharge && (
    <SectionCard title="Last discharge" key="discharge">
      <Cited source={s.last_discharge} label={`Discharge summary, ${fmtDate(s.last_discharge.record_date)}`} />
    </SectionCard>
  );

  const tests = s.key_tests.length > 0 && (
    <SectionCard title="Key tests" key="tests">
      {s.key_tests.map((t, i) => (
        <Cited key={i} source={t} label={`${t.name}: ${t.value}${t.unit ? ` ${t.unit}` : ""}`} sub={t.date ? `Tested ${fmtDate(t.date)}` : undefined} />
      ))}
    </SectionCard>
  );

  const followUps = s.follow_ups.length > 0 && (
    <SectionCard title="Follow-ups" key="followups">
      {s.follow_ups.map((f, i) => <Cited key={i} source={f} label={f.text} />)}
    </SectionCard>
  );

  const contact = (
    <SectionCard title="Emergency contact" key="contact">
      <p className="text-sm">
        {PATIENT.emergency_contact.name} · {PATIENT.emergency_contact.phone}
      </p>
    </SectionCard>
  );

  // Emergency: ordering of recorded facts (not advice). Other visits: gaps first, then the usual lists.
  // C26: what the family reported. Their words, not a document: shown apart and labelled.
  const family = (s.family_events?.length ?? 0) > 0 && (
    <FamilyEventList
      key="family"
      items={s.family_events!}
      title="Reported by the family"
      note="The family's own words, not from a document."
    />
  );

  const sections = emergency
    ? [allergies, thinnersBlock, medicines, needsChecking, family, conditions, discharge, tests, contact, gaps]
    : [gaps, family, medicines, needsChecking, conditions, allergies, tests, followUps];

  return (
    <article className="flex flex-col gap-5">
      <header>
        <p className="text-sm text-muted">{VISIT_LABEL[share.visit_type] ?? "Visit"} · Summary for the treating doctor</p>
        <h1 className="mt-1 text-2xl font-semibold">
          {PATIENT.name}, {PATIENT.age}
        </h1>
        <p className="mt-2 inline-block rounded-md bg-surface px-2.5 py-1 text-sm font-medium ring-1 ring-line">
          Link expires: {fmtExpiry(share.expires_at)}
        </p>
      </header>

      {sections}

      {s.not_yet_checked.length > 0 && (
        <p className="text-sm text-muted">
          Not yet checked by the family, so not included:{" "}
          {s.not_yet_checked.map((n) => `${n.provider} (${fmtDate(n.record_date)})`).join("; ")}.
        </p>
      )}

      <footer className="border-t border-line pt-4 text-sm text-muted">{FOOTER}</footer>
    </article>
  );
}
