// SYNTHETIC mock data matching lib/types.ts, for building UI before the APIs are ready.
// Mirrors the 6 records in docs/SPEC.md. Swap for real API calls when Imaan's routes land.
import type { MedicalRecord, Summary } from "./types";

const t = (d: string) => `${d}T09:00:00+05:30`;

export const MOCK_RECORDS: MedicalRecord[] = [
  {
    id: "00000000-0000-0000-0000-000000000001",
    provider: "Kovai Government Hospital",
    type: "discharge_summary",
    record_date: "2026-08-14",
    photo_path: null,
    language: "en",
    status: "confirmed",
    created_at: t("2026-08-14"),
    extracted: {
      medicines: [
        { name: "Clopilet", generic: "Clopidogrel", dose: "75 mg", frequency: "1-0-0", source_text: "Tab. Clopilet 75 mg OD" },
        { name: "Atorvastatin", generic: "Atorvastatin", dose: "40 mg", frequency: "0-0-1", source_text: "Tab. Atorvastatin 40 mg HS" },
        { name: "Amlodipine", generic: "Amlodipine", dose: "5 mg", frequency: "1-0-0", source_text: "Tab. Amlodipine 5 mg OD" },
        { name: "Metformin", generic: "Metformin", dose: "500 mg", frequency: "1-0-1", source_text: "Tab. Metformin 500 mg BD" },
      ],
      conditions: [
        { name: "Ischemic stroke", source_text: "Diagnosis: Acute ischemic stroke (L MCA territory)" },
        { name: "Hypertension", source_text: "K/C/O Systemic hypertension" },
        { name: "Type 2 diabetes", source_text: "K/C/O Type 2 DM" },
      ],
      allergies: [],
      tests: [],
      follow_up: [
        { kind: "visit", test_name: null, text: "Review in neurology OPD after 6 weeks", source_text: "Review neuro OPD after 6 weeks" },
      ],
    },
  },
  {
    id: "00000000-0000-0000-0000-000000000002",
    provider: "Annai Diagnostics",
    type: "lab_report",
    record_date: "2026-09-10",
    photo_path: null,
    language: "en",
    status: "confirmed",
    created_at: t("2026-09-10"),
    extracted: {
      medicines: [],
      conditions: [],
      allergies: [],
      tests: [
        { name: "HbA1c", panel: "HbA1c", value: "8.4", unit: "%", date: "2026-09-10", source_text: "HbA1c 8.4 %" },
        { name: "LDL", panel: "Lipid profile", value: "142", unit: "mg/dL", date: "2026-09-10", source_text: "LDL Cholesterol 142 mg/dL" },
        { name: "Creatinine", panel: "Kidney function", value: "1.0", unit: "mg/dL", date: "2026-09-10", source_text: "S. Creatinine 1.0 mg/dL" },
      ],
      follow_up: [],
    },
  },
  {
    id: "00000000-0000-0000-0000-000000000003",
    provider: "Sri Ranga Neuro Clinic",
    type: "prescription",
    record_date: "2026-10-08",
    photo_path: null,
    language: "en",
    status: "confirmed",
    created_at: t("2026-10-08"),
    extracted: {
      medicines: [
        { name: "Atorvastatin", generic: "Atorvastatin", dose: "80 mg", frequency: "0-0-1", source_text: "Atorvastatin 80 mg 0-0-1" },
        { name: "Clopidogrel", generic: "Clopidogrel", dose: "75 mg", frequency: "1-0-0", source_text: "Clopidogrel 75 1-0-0" },
      ],
      conditions: [],
      allergies: [],
      tests: [],
      follow_up: [
        { kind: "test", test_name: "Lipid profile", text: "Repeat lipid profile after 6 weeks", source_text: "Repeat lipid profile after 6 wks" },
      ],
    },
  },
  {
    id: "00000000-0000-0000-0000-000000000004",
    provider: "Kovai Diabetes Care",
    type: "prescription",
    record_date: "2026-11-03",
    photo_path: null,
    language: "en",
    status: "confirmed",
    created_at: t("2026-11-03"),
    extracted: {
      medicines: [
        { name: "Metformin", generic: "Metformin", dose: "1000 mg", frequency: "1-0-1", source_text: "Tab. Metformin 1000 mg BD" },
        { name: "Glimepiride", generic: "Glimepiride", dose: "1 mg", frequency: "1-0-0", source_text: "Tab. Glimepiride 1 mg OD before breakfast" },
      ],
      conditions: [],
      allergies: [],
      tests: [],
      follow_up: [],
    },
  },
  {
    id: "00000000-0000-0000-0000-000000000005",
    provider: "Sri Murugan Medicals",
    type: "pharmacy_bill",
    record_date: "2026-11-20",
    photo_path: null,
    language: "en",
    status: "confirmed",
    created_at: t("2026-11-20"),
    extracted: {
      medicines: [
        { name: "Atorva", generic: "Atorvastatin", dose: "40 mg", frequency: "", source_text: "ATORVA 40 x30" },
        { name: "Clopilet", generic: "Clopidogrel", dose: "75 mg", frequency: "", source_text: "CLOPILET 75 x30" },
        { name: "Glycomet", generic: "Metformin", dose: "1000 mg", frequency: "", source_text: "GLYCOMET 1000 x60" },
      ],
      conditions: [],
      allergies: [],
      tests: [],
      follow_up: [],
    },
  },
  {
    // Added live in the demo: starts as ai_read, caregiver confirms it.
    id: "00000000-0000-0000-0000-000000000006",
    provider: "Local clinic, Peelamedu",
    type: "prescription",
    record_date: "2026-11-25",
    photo_path: null,
    language: "ta",
    status: "ai_read",
    created_at: t("2026-11-25"),
    extracted: {
      // generic: null -> the review screen asks Lakshmi to fill it in (rule 7)
      medicines: [{ name: "Ascoril", generic: null, dose: "10 ml", frequency: "1-1-1", source_text: "இருமல் மருந்து (Syp. Ascoril) 10 ml — மூன்று வேளை (1-1-1)" }],
      conditions: [],
      allergies: [{ name: "Penicillin (rash)", source_text: "பென்சிலின் ஒவ்வாமை (Penicillin allergy — rash)" }],
      tests: [],
      follow_up: [],
    },
  },
];

const src = (i: number, source_text: string) => {
  const r = MOCK_RECORDS[i];
  return { record_id: r.id, provider: r.provider, record_date: r.record_date, source_text };
};

/** What /api/summary should return for New specialist, before record #6 is confirmed. */
export const MOCK_SUMMARY: Summary = {
  visit_type: "new_specialist",
  language: "en",
  medicines: [
    { name: "Clopidogrel", generic: "Clopidogrel", dose: "75 mg", frequency: "1-0-0", high_attention: true, ...src(2, "Clopidogrel 75 1-0-0") },
    { name: "Atorvastatin", generic: "Atorvastatin", dose: "80 mg", frequency: "0-0-1", high_attention: false, ...src(2, "Atorvastatin 80 mg 0-0-1") },
    { name: "Metformin", generic: "Metformin", dose: "1000 mg", frequency: "1-0-1", high_attention: false, ...src(3, "Tab. Metformin 1000 mg BD") },
    { name: "Glimepiride", generic: "Glimepiride", dose: "1 mg", frequency: "1-0-0", high_attention: false, ...src(3, "Tab. Glimepiride 1 mg OD before breakfast") },
    { name: "Amlodipine", generic: "Amlodipine", dose: "5 mg", frequency: "1-0-0", high_attention: false, ...src(0, "Tab. Amlodipine 5 mg OD") },
  ],
  needs_checking: [],
  conditions: [
    { name: "Ischemic stroke", ...src(0, "Diagnosis: Acute ischemic stroke (L MCA territory)") },
    { name: "Hypertension", ...src(0, "K/C/O Systemic hypertension") },
    { name: "Type 2 diabetes", ...src(0, "K/C/O Type 2 DM") },
  ],
  allergies: [],
  key_tests: [
    { name: "HbA1c", panel: "HbA1c", value: "8.4", unit: "%", date: "2026-09-10", ...src(1, "HbA1c 8.4 %") },
    { name: "LDL", panel: "Lipid profile", value: "142", unit: "mg/dL", date: "2026-09-10", ...src(1, "LDL Cholesterol 142 mg/dL") },
  ],
  follow_ups: [
    { kind: "test", test_name: "Lipid profile", text: "Repeat lipid profile after 6 weeks", ...src(2, "Repeat lipid profile after 6 wks") },
    { kind: "visit", test_name: null, text: "Review in neurology OPD after 6 weeks", ...src(0, "Review neuro OPD after 6 weeks") },
  ],
  last_discharge: src(0, "Discharge summary"),
  gaps: [
    {
      kind: "dose_mismatch",
      medicine: "Atorvastatin",
      prescribed: { name: "Atorvastatin", generic: "Atorvastatin", dose: "80 mg", frequency: "0-0-1", high_attention: false, ...src(2, "Atorvastatin 80 mg 0-0-1") },
      later: { name: "Atorva", generic: "Atorvastatin", dose: "40 mg", frequency: "", high_attention: false, ...src(4, "ATORVA 40 x30") },
      message: "Atorvastatin: 80 mg on the Sri Ranga Neuro Clinic prescription (08 Oct 2026); 40 mg (Atorva 40) on the Sri Murugan Medicals bill (20 Nov 2026). The doses differ.",
      question: "The Sri Ranga Neuro Clinic prescription (08 Oct 2026) says Atorvastatin 80 mg, but the Sri Murugan Medicals bill (20 Nov 2026) shows Atorva 40 mg. Which dose should he take?",
    },
    {
      kind: "missing_follow_up_test",
      follow_up: { kind: "test", test_name: "Lipid profile", text: "Repeat lipid profile after 6 weeks", ...src(2, "Repeat lipid profile after 6 wks") },
      message: "Follow-up \"Repeat lipid profile after 6 weeks\" (Sri Ranga Neuro Clinic, 08 Oct 2026): no lipid profile report after that date is in the records.",
      question: "Sri Ranga Neuro Clinic (08 Oct 2026) asked for \"Repeat lipid profile after 6 weeks\". That test isn't in the records. Should it be done now?",
    },
    { kind: "no_allergy_recorded", message: "No allergy is recorded in any checked record.", question: "No allergy is recorded in any of his records. Does he have any allergy we should note?" },
  ],
  not_yet_checked: [
    { record_id: MOCK_RECORDS[5].id, provider: MOCK_RECORDS[5].provider, record_date: MOCK_RECORDS[5].record_date, type: "prescription" },
  ],
  generated_at: "2026-12-05T11:00:00+05:30",
};
