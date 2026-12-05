// Shared contract for the whole team. Change only with the tech lead (see docs/SPEC.md).

export type Lang = "en" | "ta";
export type VisitType = "new_specialist" | "emergency" | "follow_up";
export type RecordType = "discharge_summary" | "prescription" | "lab_report" | "pharmacy_bill" | "other";
export type RecordStatus = "ai_read" | "confirmed";

/** Fixed panel list used by tests.panel and follow_up.test_name (rule 3 matches on it). */
export const PANELS = [
  "Lipid profile",
  "HbA1c",
  "Blood sugar",
  "CBC",
  "Kidney function",
  "Liver function",
  "Thyroid",
  "Urine routine",
  "Other",
] as const;
export type Panel = (typeof PANELS)[number];

// ---------- What the AI extracts from one record ----------
// Values are English; source_text is copied exactly as written (Tamil stays Tamil).

export type Medicine = {
  name: string; // as written on the document (brand or generic), e.g. "Atorva"
  generic: string | null; // generic name in English, e.g. "Atorvastatin"; null = AI unsure, caregiver fills it in
  dose: string; // e.g. "40 mg"
  frequency: string; // e.g. "0-0-1", "BD"
  source_text: string;
};
export type Condition = { name: string; source_text: string };
export type Allergy = { name: string; source_text: string };
export type Test = {
  name: string; // e.g. "LDL"
  panel: Panel;
  value: string;
  unit: string;
  date: string | null; // YYYY-MM-DD
  source_text: string;
};
export type FollowUp =
  | { kind: "test"; test_name: Panel; text: string; source_text: string }
  | { kind: "visit"; test_name: null; text: string; source_text: string };

export type Extracted = {
  medicines: Medicine[];
  conditions: Condition[];
  allergies: Allergy[];
  tests: Test[];
  follow_up: FollowUp[];
};

export const EMPTY_EXTRACTED: Extracted = {
  medicines: [],
  conditions: [],
  allergies: [],
  tests: [],
  follow_up: [],
};

// ---------- Database rows ----------

export type MedicalRecord = {
  id: string;
  provider: string;
  type: RecordType;
  record_date: string | null; // YYYY-MM-DD
  photo_path: string | null;
  language: Lang;
  extracted: Extracted;
  status: RecordStatus;
  caregiver_note?: string | null; // C18: shown as "Added by Lakshmi"; never a cited fact, never used by rules or chat
  created_at: string;
};

// ---------- Summary (every item is cited to its record) ----------

export type Source = {
  record_id: string;
  provider: string;
  record_date: string | null;
  source_text: string;
};

/** A current medicine. Rules match on `generic` (never on `name`); `name` is shown underneath as written. */
export type SummaryMedicine = Omit<Medicine, "source_text" | "generic"> & { generic: string } & Source & { high_attention: boolean };
/** A medicine whose generic is still null: listed under "needs checking", skipped by rules 1–2. */
export type NeedsCheckingMedicine = Omit<Medicine, "source_text" | "generic"> & Source;
export type SummaryCondition = Omit<Condition, "source_text"> & Source;
export type SummaryAllergy = Omit<Allergy, "source_text"> & Source;
export type SummaryTest = Omit<Test, "source_text"> & Source;
export type SummaryFollowUp = Omit<FollowUp, "source_text"> & Source;

/** message = the recorded fact; question = the same gap as a question for the caregiver to ask the doctor (never advice). */
export type Gap =
  | { kind: "dose_mismatch"; medicine: string; prescribed: SummaryMedicine; later: SummaryMedicine; message: string; question: string } // medicine = generic
  | { kind: "missing_follow_up_test"; follow_up: SummaryFollowUp; message: string; question: string }
  | { kind: "no_allergy_recorded"; message: string; question: string };

export type NotYetChecked = { record_id: string; provider: string; record_date: string | null; type: RecordType };

export type Summary = {
  visit_type: VisitType;
  language: Lang;
  medicines: SummaryMedicine[]; // current medicines (rule 1); emergency order puts high_attention first
  needs_checking: NeedsCheckingMedicine[]; // rule 7: generic = null
  conditions: SummaryCondition[];
  allergies: SummaryAllergy[];
  key_tests: SummaryTest[];
  follow_ups: SummaryFollowUp[];
  last_discharge: Source | null;
  gaps: Gap[];
  not_yet_checked: NotYetChecked[];
  generated_at: string;
  /** C26: events the caregiver reported (newest first). Not from a document: shown apart, never in the rules or chat. */
  family_events?: FamilyEventItem[];
};

/** C26: one thing the family reported, e.g. "Fell in the bathroom". Caregiver's words, not a cited fact. */
export type FamilyEvent = { id: string; event_date: string; text: string; created_at: string };
export type FamilyEventItem = Pick<FamilyEvent, "event_date" | "text">;

// ---------- API contracts ----------

export type ExtractRequest = { imageBase64: string; mimeType: string; caregiver_note?: string }; // note = hint only (C18)
export type ExtractResponse = {
  provider: string | null;
  type: RecordType;
  record_date: string | null;
  language: Lang;
  extracted: Extracted;
};

export type SummaryRequest = { visit_type: VisitType; language: Lang };
export type SummaryResponse = Summary;

export type ShareRequest = { visit_type: VisitType };
export type ShareResponse = { code: string; url: string; expires_at: string };

/** What get_share(p_code) returns; null when the code is unknown or expired. */
export type SharedSnapshot = { visit_type: VisitType; summary: Summary; expires_at: string } | null;

export type ChatRequest = { question: string; language: Lang };
export type ChatResponse = { answer: string; record_ids: string[] };

export type ApiError = { error: string };
