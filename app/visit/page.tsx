"use client";

// Visit summary for the caregiver (CORE 2). Calls /api/summary; every item is cited to its source record.
// /visit?type=emergency opens straight on Emergency (one-tap from home, change log C14).
// Not triage: no red/amber, no scores, no "risk" words. Ordering of recorded facts only.
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { PageTitle, SectionCard } from "@/components/ui/Card";
import { Cited, fmtDate } from "@/components/ui/Cited";
import { FamilyEventList } from "@/components/ui/FamilyEventList";
import { useLang } from "@/components/ui/lang";
import { PATIENT } from "@/lib/patient";
import MedicineInfoButton from "@/components/ui/MedicineInfo";
import type { Summary, SummaryMedicine, VisitType } from "@/lib/types";

const VISIT_TYPES: VisitType[] = ["new_specialist", "emergency", "follow_up"];

function parseType(v: string | null): VisitType {
  return VISIT_TYPES.includes(v as VisitType) ? (v as VisitType) : "new_specialist";
}

export default function VisitPage() {
  // useSearchParams needs a Suspense boundary in this Next version.
  return (
    <Suspense fallback={null}>
      <Visit />
    </Suspense>
  );
}

function Visit() {
  const { t, lang } = useLang();
  const router = useRouter();
  const visit = parseType(useSearchParams().get("type"));
  // Result of the latest request, tagged with what it was for; "loading" = the tag doesn't match the screen yet.
  const key = `${visit}|${lang}`;
  const [result, setResult] = useState<{ key: string; summary?: Summary; error?: boolean } | null>(null);
  const loading = result?.key !== key;
  const error = !loading && !!result?.error;
  const [lastSummary, setLastSummary] = useState<Summary | null>(null); // keep showing the previous one while loading
  const summary = (!loading && result?.summary) || lastSummary;

  useEffect(() => {
    let cancelled = false;
    fetch("/api/summary", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ visit_type: visit, language: lang }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok || "error" in data) throw new Error(data.error ?? "failed");
        if (cancelled) return;
        setResult({ key, summary: data as Summary });
        setLastSummary(data as Summary);
      })
      .catch(() => !cancelled && setResult({ key, error: true }));
    return () => {
      cancelled = true;
    };
  }, [key, visit, lang]);

  const choose = (v: VisitType) => router.replace(`/visit?type=${v}`, { scroll: false });

  return (
    <div>
      <PageTitle sub={t.summary.intro}>{t.summary.title}</PageTitle>

      {/* How this screen works, in three steps. */}
      <ol className="mb-5 grid grid-cols-3 gap-2">
        {t.summary.steps.map((step, i) => (
          <li key={step} className="flex items-center gap-2 rounded-xl border border-line bg-surface px-2.5 py-2 text-xs font-medium leading-tight">
            <span aria-hidden className="grid size-5 shrink-0 place-items-center rounded-full bg-background text-[11px] font-semibold text-muted ring-1 ring-line">
              {i + 1}
            </span>
            {step}
          </li>
        ))}
      </ol>

      <h2 className="mb-2 text-sm font-semibold">{t.summary.chooseVisit}</h2>
      <div role="group" aria-label={t.summary.chooseVisit} className="grid grid-cols-3 gap-1 rounded-xl bg-background p-1 ring-1 ring-line">
        {VISIT_TYPES.map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={visit === v}
            onClick={() => choose(v)}
            className={`min-h-11 rounded-lg px-2 text-sm font-medium transition-colors ${
              visit === v ? "bg-surface text-primary shadow-sm ring-1 ring-line" : "text-muted hover:text-ink"
            }`}
          >
            {t.visitTypes[v]}
          </button>
        ))}
      </div>
      {/* What this visit type puts on the page. */}
      <p aria-live="polite" className="mb-5 mt-2 px-1 text-sm leading-snug text-muted">{t.summary.visitHelp[visit]}</p>

      {error && <p className="rounded-xl bg-notice p-4 text-sm text-notice-ink">{t.summary.loadError}</p>}
      {!error && !summary && <p className="text-sm text-muted">{t.common.loading}</p>}
      {!error && summary && (
        <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"} aria-busy={loading}>
          <SummaryBody s={summary} />
          <div className="sticky bottom-[calc(5rem+env(safe-area-inset-bottom))] z-10 mt-6 lg:static">
            <ButtonLink href={`/share?type=${summary.visit_type}`} className="w-full shadow-lg shadow-primary/20 lg:shadow-none">
              {t.summary.share}
            </ButtonLink>
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryBody({ s }: { s: Summary }) {
  const { t } = useLang();
  const x = t.summary;
  const emergency = s.visit_type === "emergency";
  const thinners = s.medicines.filter((m) => m.high_attention);
  // C16: in Emergency the second list excludes what is already under "Blood thinners and insulin on record".
  const others = emergency ? s.medicines.filter((m) => !m.high_attention) : s.medicines;

  const med = (m: SummaryMedicine, i: number) => (
    <div key={i} className="flex items-start gap-1">
      <div className="min-w-0 flex-1">
        <Cited
          source={m}
          label={`${m.generic}${m.dose ? ` ${m.dose}` : ""}${m.frequency ? ` · ${m.frequency}` : ""}`}
          sub={m.name.trim().toLowerCase() !== m.generic.trim().toLowerCase() ? m.name : undefined}
          showLabel={x.source}
        />
      </div>
      <MedicineInfoButton generic={m.generic} />
    </div>
  );

  const gapItems = s.gaps.map((g, i) => (
    <div key={i} className="rounded-lg bg-check-soft p-3 text-check">
      <p className="text-sm">{g.message}</p>
      <div className="mt-2 flex flex-col gap-1">
        {g.kind === "dose_mismatch" && (
          <>
            <Cited source={g.prescribed} label={`${g.prescribed.generic} ${g.prescribed.dose}`} showLabel={x.source} />
            <Cited source={g.later} label={`${g.later.name} ${g.later.dose}`} showLabel={x.source} />
          </>
        )}
        {g.kind === "missing_follow_up_test" && <Cited source={g.follow_up} label={g.follow_up.text} showLabel={x.source} />}
      </div>
    </div>
  ));

  // C15: New specialist / Follow-up fold the gaps into one chip. Emergency stays fully expanded.
  const gaps =
    s.gaps.length > 0 &&
    (emergency ? (
      <SectionCard title={x.gaps} key="gaps">{gapItems}</SectionCard>
    ) : (
      <Fold key="gaps" title={x.thingsToCheck(s.gaps.length)} tone="gap">{gapItems}</Fold>
    ));

  // "Questions to ask the doctor": each gap as a question, with the records it comes from (caregiver side only).
  const questions = !emergency && s.gaps.length > 0 && (
    <SectionCard title={x.questionsTitle} key="questions">
      <p className="-mt-1 text-sm text-muted">{x.questionsSub}</p>
      <ol className="flex flex-col gap-3">
        {s.gaps.map((g, i) => (
          <li key={i} className="flex gap-3 rounded-lg border border-line p-3">
            <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-check-soft text-sm font-semibold text-check">
              {i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-base leading-relaxed">{g.question}</p>
              {g.kind !== "no_allergy_recorded" && (
                <div className="mt-2 flex flex-col gap-1">
                  {g.kind === "dose_mismatch" && (
                    <>
                      <Cited source={g.prescribed} label={`${g.prescribed.generic} ${g.prescribed.dose}`} showLabel={x.source} />
                      <Cited source={g.later} label={`${g.later.name} ${g.later.dose}`} showLabel={x.source} />
                    </>
                  )}
                  {g.kind === "missing_follow_up_test" && <Cited source={g.follow_up} label={g.follow_up.text} showLabel={x.source} />}
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>
    </SectionCard>
  );

  const allergies = (
    <SectionCard title={x.allergies} key="allergies">
      {s.allergies.length === 0 ? (
        <p className="text-sm text-muted">{x.noAllergyRecorded}</p>
      ) : (
        s.allergies.map((a, i) => <Cited key={i} source={a} label={a.name} showLabel={x.source} />)
      )}
    </SectionCard>
  );

  const thinnersBlock = emergency && thinners.length > 0 && (
    <SectionCard title={x.bloodThinners} key="thinners">
      {thinners.map(med)}
    </SectionCard>
  );

  const medicines = others.length > 0 && (
    <SectionCard title={emergency && thinners.length > 0 ? x.otherMedicines : x.medicines} key="medicines">
      {others.map(med)}
    </SectionCard>
  );

  const needsChecking = s.needs_checking.length > 0 && (
    <SectionCard title={x.needsChecking} key="needs">
      {s.needs_checking.map((m, i) => (
        <Cited key={i} source={m} label={`${m.name}${m.dose ? ` ${m.dose}` : ""}`} sub={x.genericNotConfirmed} showLabel={x.source} />
      ))}
    </SectionCard>
  );

  const conditions = s.conditions.length > 0 && (
    <SectionCard title={x.conditions} key="conditions">
      {s.conditions.map((c, i) => <Cited key={i} source={c} label={c.name} showLabel={x.source} />)}
    </SectionCard>
  );

  const discharge = s.last_discharge && (
    <SectionCard title={x.lastDischarge} key="discharge">
      <Cited source={s.last_discharge} label={`${s.last_discharge.provider}, ${fmtDate(s.last_discharge.record_date)}`} showLabel={x.source} />
    </SectionCard>
  );

  const tests = s.key_tests.length > 0 && (
    <SectionCard title={x.keyTests} key="tests">
      {s.key_tests.map((k, i) => (
        <Cited key={i} source={k} label={`${k.name}: ${k.value}${k.unit ? ` ${k.unit}` : ""}`} showLabel={x.source} />
      ))}
    </SectionCard>
  );

  const followUps = s.follow_ups.length > 0 && (
    <SectionCard title={x.followUps} key="followups">
      {s.follow_ups.map((f, i) => <Cited key={i} source={f} label={f.text} showLabel={x.source} />)}
    </SectionCard>
  );

  const contact = (
    <SectionCard title={x.emergencyContact} key="contact">
      <p className="text-sm">
        {PATIENT.emergency_contact.name} · {PATIENT.emergency_contact.phone}
      </p>
    </SectionCard>
  );

  // C26: the family's own reports, shown apart from the cited facts and labelled as such.
  const familyEvents = (s.family_events?.length ?? 0) > 0 && (
    <FamilyEventList key="family" items={s.family_events!} title={t.events.title} note={t.events.notDocument} />
  );

  // Emergency: allergies → blood thinners and insulin → other medicines → conditions → last discharge → key tests → contact.
  const sections = emergency
    ? [allergies, thinnersBlock, medicines, needsChecking, familyEvents, conditions, discharge, tests, contact, gaps]
    : [
        gaps,
        questions,
        familyEvents,
        medicines,
        needsChecking,
        <Fold key="conditions-allergies" title={x.conditionsAllergies}>{conditions}{allergies}</Fold>,
        (tests || followUps) && <Fold key="tests-follow-ups" title={x.testsFollowUps}>{tests}{followUps}</Fold>,
      ];

  return (
    <div className="flex flex-col gap-5">
      {sections}

      {s.not_yet_checked.length > 0 && (
        <div className="rounded-xl bg-notice p-4 text-sm text-notice-ink">
          <div className="mb-1 flex items-center gap-2">
            <Badge tone="unchecked">{x.notYetChecked}</Badge>
          </div>
          {s.not_yet_checked.map((n) => `${n.provider} (${fmtDate(n.record_date)})`).join("; ")}. {x.notYetCheckedHint}
        </div>
      )}

      <p className="border-t border-line pt-4 text-sm text-muted">{t.common.footer}</p>
    </div>
  );
}

/** A collapsed group (C15). Native <details>: keyboard and screen-reader friendly, no state needed. */
function Fold({ title, tone, children }: { title: string; tone?: "gap"; children: React.ReactNode }) {
  return (
    <details
      className={`group rounded-2xl border ${tone === "gap" ? "border-check/25 bg-check-soft text-check" : "border-line bg-surface"}`}
    >
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 py-3 font-semibold marker:hidden">
        <span>{title}</span>
        <span aria-hidden className="text-muted transition-transform group-open:rotate-180">⌄</span>
      </summary>
      <div className="flex flex-col gap-3 px-3 pb-3">{children}</div>
    </details>
  );
}
