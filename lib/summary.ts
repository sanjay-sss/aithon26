// One summary builder (spec v4). /api/summary and /api/share both call buildSummary, so they can't drift.
// Applies SUMMARY RULES 1–7 in code. Facts only: no advice, no scores, no "risk" words.
import { isHighAttention } from "./high-attention";
import { normalizeDose } from "./normalize";
import type {
  Gap,
  Lang,
  MedicalRecord,
  NeedsCheckingMedicine,
  NotYetChecked,
  Source,
  Summary,
  SummaryAllergy,
  SummaryCondition,
  SummaryFollowUp,
  SummaryMedicine,
  SummaryTest,
  VisitType,
} from "./types";

const key = (s: string) => s.trim().toLowerCase();
const dateOf = (r: MedicalRecord) => r.record_date ?? ""; // undated records sort as oldest

/** Oldest first; same date -> earlier created_at first. */
function byDate(a: MedicalRecord, b: MedicalRecord) {
  return dateOf(a).localeCompare(dateOf(b)) || a.created_at.localeCompare(b.created_at);
}

function source(r: MedicalRecord, source_text: string): Source {
  return { record_id: r.id, provider: r.provider, record_date: r.record_date, source_text };
}

type RecordType = MedicalRecord["type"];

const TYPE_LABEL: Record<Lang, Record<RecordType, string>> = {
  en: { discharge_summary: "discharge summary", prescription: "prescription", lab_report: "lab report", pharmacy_bill: "bill", other: "record" },
  ta: { discharge_summary: "டிஸ்சார்ஜ் அறிக்கை", prescription: "மருந்துச் சீட்டு", lab_report: "பரிசோதனை அறிக்கை", pharmacy_bill: "மருந்தகப் பில்", other: "பதிவு" },
};

/** en: "2026-10-08" -> "08 Oct 2026"; ta: "08-10-2026" */
function fmt(d: string | null, lang: Lang): string {
  if (!d) return lang === "ta" ? "தேதி இல்லை" : "undated";
  const [y, m, day] = d.split("-");
  if (lang === "ta") return `${day}-${m}-${y}`;
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${day} ${months[Number(m) - 1] ?? m} ${y}`;
}

/** Gap messages, written in code for both languages (no AI). Facts only, no advice. Medicine names stay in English. */
const MSG = {
  doseMismatch: (lang: Lang, g: string, dose: string, prov: string, type: RecordType, date: string | null, laterDose: string, laterName: string | null, laterProv: string, laterType: RecordType, laterDate: string | null) =>
    lang === "ta"
      ? `${g}: ${prov} ${TYPE_LABEL.ta[type]} (${fmt(date, "ta")}) இல் ${dose}; ${laterProv} ${TYPE_LABEL.ta[laterType]} (${fmt(laterDate, "ta")}) இல் ${laterDose}${laterName ? ` ("${laterName}")` : ""}. அளவுகள் வேறுபடுகின்றன.`
      : `${g}: ${dose} on the ${prov} ${TYPE_LABEL.en[type]} (${fmt(date, "en")}); ${laterDose}${laterName ? ` (as "${laterName}")` : ""} on the ${laterProv} ${TYPE_LABEL.en[laterType]} (${fmt(laterDate, "en")}). The doses differ.`,
  missingTest: (lang: Lang, text: string, prov: string, date: string | null, panel: string) =>
    lang === "ta"
      ? `பின்தொடர்தல் "${text}" (${prov}, ${fmt(date, "ta")}): அந்தத் தேதிக்குப் பிறகு ${panel} அறிக்கை பதிவுகளில் இல்லை.`
      : `Follow-up "${text}" (${prov}, ${fmt(date, "en")}): no ${panel} report after that date is in the records.`,
  noAllergy: (lang: Lang) =>
    lang === "ta" ? "சரிபார்க்கப்பட்ட எந்தப் பதிவிலும் ஒவ்வாமை குறிப்பிடப்படவில்லை." : "No allergy is recorded in any checked record.",
};

/**
 * "Questions to ask the doctor": each gap as a question the caregiver can read out or show.
 * Questions only, never advice: the doctor decides. Written in code for both languages (no AI).
 */
const QUESTION = {
  doseMismatch: (lang: Lang, g: string, dose: string, prov: string, type: RecordType, date: string | null, laterDose: string, laterName: string | null, laterProv: string, laterType: RecordType, laterDate: string | null) =>
    lang === "ta"
      ? `${prov} ${TYPE_LABEL.ta[type]} (${fmt(date, "ta")}) இல் ${g} ${dose} என்று உள்ளது; ஆனால் ${laterProv} ${TYPE_LABEL.ta[laterType]} (${fmt(laterDate, "ta")}) இல் ${laterName ?? g} ${laterDose} என்று உள்ளது. அவர் எந்த அளவை எடுத்துக்கொள்ள வேண்டும்?`
      : `The ${prov} ${TYPE_LABEL.en[type]} (${fmt(date, "en")}) says ${g} ${dose}, but the ${laterProv} ${TYPE_LABEL.en[laterType]} (${fmt(laterDate, "en")}) shows ${laterName ?? g} ${laterDose}. Which dose should he take?`,
  missingTest: (lang: Lang, text: string, prov: string, date: string | null) =>
    lang === "ta"
      ? `${prov} (${fmt(date, "ta")}) "${text}" என்று கேட்டிருந்தார்கள். அந்தப் பரிசோதனை பதிவுகளில் இல்லை. அதை இப்போது செய்ய வேண்டுமா?`
      : `${prov} (${fmt(date, "en")}) asked for "${text}". That test isn't in the records. Should it be done now?`,
  noAllergy: (lang: Lang) =>
    lang === "ta"
      ? "அவருடைய எந்தப் பதிவிலும் ஒவ்வாமை குறிப்பிடப்படவில்லை. குறித்துக்கொள்ள வேண்டிய ஒவ்வாமை ஏதேனும் அவருக்கு உள்ளதா?"
      : "No allergy is recorded in any of his records. Does he have any allergy we should note?",
};

/**
 * Build the visit summary from ALL records (confirmed + ai_read).
 * Only confirmed records feed the facts and rules; ai_read records are listed as "not yet checked".
 * language = wording of gap messages only ("ta" for the family screen; the doctor share always uses "en").
 */
export function buildSummary(records: MedicalRecord[], visitType: VisitType, language: Lang = "en"): Summary {
  const confirmed = records.filter((r) => r.status === "confirmed").sort(byDate);
  const unchecked = records.filter((r) => r.status === "ai_read").sort(byDate);

  // Rule 1: current medicine per generic = latest prescription / discharge summary that has it.
  const current = new Map<string, SummaryMedicine>();
  const currentRecord = new Map<string, MedicalRecord>();
  for (const r of confirmed) {
    if (r.type !== "prescription" && r.type !== "discharge_summary") continue;
    for (const m of r.extracted.medicines) {
      if (!m.generic) continue; // rule 7
      const k = key(m.generic);
      current.set(k, {
        name: m.name,
        generic: m.generic,
        dose: m.dose,
        frequency: m.frequency,
        high_attention: isHighAttention(m.generic),
        ...source(r, m.source_text),
      });
      currentRecord.set(k, r);
    }
  }

  const gaps: Gap[] = [];

  // Rule 2: a record dated AFTER the latest prescription shows a different dose for the same generic.
  for (const [k, med] of current) {
    const rx = currentRecord.get(k)!;
    let later: SummaryMedicine | null = null;
    let laterType: RecordType = "other";
    for (const r of confirmed) {
      if (!r.record_date || !rx.record_date || r.record_date <= rx.record_date) continue;
      for (const m of r.extracted.medicines) {
        if (!m.generic || key(m.generic) !== k || !m.dose) continue;
        if (normalizeDose(m.dose) !== normalizeDose(med.dose)) {
          laterType = r.type;
          later = { name: m.name, generic: m.generic, dose: m.dose, frequency: m.frequency, high_attention: med.high_attention, ...source(r, m.source_text) };
        }
      }
    }
    if (later) {
      const laterName = key(later.name) !== key(later.generic) ? later.name : null;
      gaps.push({
        kind: "dose_mismatch",
        medicine: med.generic,
        prescribed: med,
        later,
        message: MSG.doseMismatch(language, med.generic, med.dose, med.provider, rx.type, med.record_date, later.dose, laterName, later.provider, laterType, later.record_date),
        question: QUESTION.doseMismatch(language, med.generic, med.dose, med.provider, rx.type, med.record_date, later.dose, laterName, later.provider, laterType, later.record_date),
      });
    }
  }

  // Rule 3: follow-up test with no lab report of that panel dated after the follow-up's record.
  const follow_ups: SummaryFollowUp[] = [];
  const flaggedPanels = new Map<string, Gap>();
  for (const r of confirmed) {
    for (const f of r.extracted.follow_up) {
      const fu = { ...f, ...source(r, f.source_text) } as SummaryFollowUp;
      follow_ups.push(fu);
      if (f.kind !== "test") continue;
      const done = confirmed.some(
        (lab) =>
          lab.type === "lab_report" &&
          !!lab.record_date &&
          !!r.record_date &&
          lab.record_date > r.record_date &&
          lab.extracted.tests.some((t) => t.panel === f.test_name),
      );
      const k = key(f.test_name);
      if (done) {
        flaggedPanels.delete(k); // a later follow-up for the same panel that was done replaces an older flag
      } else {
        flaggedPanels.set(k, {
          kind: "missing_follow_up_test",
          follow_up: fu,
          message: MSG.missingTest(language, f.text, r.provider, r.record_date, f.test_name),
          question: QUESTION.missingTest(language, f.text, r.provider, r.record_date),
        });
      }
    }
  }
  gaps.push(...flaggedPanels.values());

  // Facts, each cited.
  const conditions = dedupe(
    confirmed.flatMap((r) => r.extracted.conditions.map((c): SummaryCondition => ({ name: c.name, ...source(r, c.source_text) }))),
    (c) => key(c.name),
  );
  const allergies = dedupe(
    confirmed.flatMap((r) => r.extracted.allergies.map((a): SummaryAllergy => ({ name: a.name, ...source(r, a.source_text) }))),
    (a) => key(a.name),
  );
  const key_tests = dedupe(
    confirmed.flatMap((r) =>
      r.extracted.tests.map((t): SummaryTest => ({ ...t, ...source(r, t.source_text), date: t.date ?? r.record_date })),
    ),
    (t) => key(t.name),
  );

  // Rule 4
  if (allergies.length === 0) {
    gaps.push({ kind: "no_allergy_recorded", message: MSG.noAllergy(language), question: QUESTION.noAllergy(language) });
  }

  // Rule 7: medicines with no generic yet.
  const needs_checking: NeedsCheckingMedicine[] = confirmed.flatMap((r) =>
    r.extracted.medicines
      .filter((m) => !m.generic)
      .map((m) => ({ name: m.name, dose: m.dose, frequency: m.frequency, ...source(r, m.source_text) })),
  );

  // Rule 6
  const not_yet_checked: NotYetChecked[] = unchecked.map((r) => ({
    record_id: r.id,
    provider: r.provider,
    record_date: r.record_date,
    type: r.type,
  }));

  const lastDischarge = confirmed.filter((r) => r.type === "discharge_summary").at(-1);
  const last_discharge: Source | null = lastDischarge
    ? source(lastDischarge, lastDischarge.extracted.conditions[0]?.source_text ?? "Discharge summary")
    : null;

  // Ordering. Newest first everywhere; Emergency puts blood thinners and insulin first (rule 5).
  const newestFirst = <T extends { record_date: string | null }>(a: T, b: T) =>
    (b.record_date ?? "").localeCompare(a.record_date ?? "");
  const medicines = [...current.values()].sort(newestFirst);
  if (visitType === "emergency") medicines.sort((a, b) => Number(b.high_attention) - Number(a.high_attention));

  return {
    visit_type: visitType,
    language,
    medicines,
    needs_checking,
    conditions: conditions.sort(newestFirst),
    allergies: allergies.sort(newestFirst),
    key_tests: key_tests.sort(newestFirst),
    follow_ups: follow_ups.sort(newestFirst),
    last_discharge,
    gaps,
    not_yet_checked,
    generated_at: new Date().toISOString(),
  };
}

/** Keep the newest item per key (input is oldest first). */
function dedupe<T>(items: T[], k: (x: T) => string): T[] {
  const m = new Map<string, T>();
  for (const x of items) {
    const kk = k(x);
    m.delete(kk);
    m.set(kk, x);
  }
  return [...m.values()];
}
