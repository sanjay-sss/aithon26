// "About this medicine" (the ✨ button next to each medicine). Everything here is CODE, not AI:
//  1. about       — a plain-language general description from a fixed reference list (simplified from
//                   MedlinePlus, U.S. National Library of Medicine). General information, not about Palanisamy.
//  2. how_to_take — decodes the instruction codes on his own records ("0-0-1", "BD", "HS", "before food").
//  3. history     — every confirmed record that mentions the medicine: who, when, dose changes, bills.
// No advice: never says to start, stop or change anything. Used by POST /api/medicine.
import { normalizeDose, sameGeneric } from "./normalize";
import { buildSummary } from "./summary";
import type { Lang, MedicalRecord } from "./types";

export type MedicineHistoryItem = {
  record_id: string;
  provider: string;
  record_date: string | null;
  record_type: MedicalRecord["type"];
  type_label: string; // "prescription", "bill"… in the requested language
  name_as_written: string; // e.g. "Atorva"
  dose: string;
  frequency: string; // as written, "" on most bills
  how_to_take: string | null; // decoded frequency, null if nothing written
  change: string; // "First in the records", "Dose changed: 40 mg → 80 mg", "Bought 30"…
  source_text: string; // the exact line on the document
};

export type MedicineInfo = {
  generic: string;
  /** null = this medicine is not in our reference list yet: show nothing (never ask AI to fill it in). */
  about: { text: string; source: string } | null;
  /** The current entry (latest prescription/discharge, rule 1); null if none. */
  current: {
    name_as_written: string;
    dose: string;
    frequency: string;
    how_to_take: string | null;
    provider: string;
    record_date: string | null;
    source_text: string;
  } | null;
  /** A dose mismatch between records (rule 2), already worded as a fact + the question to ask. */
  attention: { message: string; question: string } | null;
  history: MedicineHistoryItem[]; // oldest first
  disclaimer: string;
};

// ---------- 1. General description (fixed list, reviewed by the team) ----------

const SOURCE: Record<Lang, string> = {
  en: "General information, simplified from MedlinePlus (U.S. National Library of Medicine). Not specific to Palanisamy.",
  ta: "பொதுவான தகவல், MedlinePlus (அமெரிக்க தேசிய மருத்துவ நூலகம்) அடிப்படையில் எளிமைப்படுத்தப்பட்டது. பழனிசாமிக்கு மட்டுமானது அல்ல.",
};

const ABOUT: Record<string, Record<Lang, string>> = {
  clopidogrel: {
    en: "A medicine that helps stop blood clots from forming. It is often given after a stroke or heart attack to help prevent another one.",
    ta: "இரத்தக் கட்டிகள் உருவாவதைத் தடுக்க உதவும் மருந்து. பக்கவாதம் அல்லது மாரடைப்புக்குப் பிறகு மீண்டும் வராமல் தடுக்க அடிக்கடி கொடுக்கப்படுகிறது.",
  },
  aspirin: {
    en: "In low doses, a medicine that helps stop blood clots from forming, to help prevent a stroke or heart attack. In higher doses it relieves pain and fever.",
    ta: "குறைந்த அளவில், பக்கவாதம் அல்லது மாரடைப்பைத் தடுக்க இரத்தக் கட்டிகள் உருவாவதைத் தடுக்கும் மருந்து. அதிக அளவில் வலி, காய்ச்சலைக் குறைக்கும்.",
  },
  atorvastatin: {
    en: "A medicine that lowers cholesterol (fats) in the blood, which helps lower the chance of a stroke or heart attack.",
    ta: "இரத்தத்தில் உள்ள கொழுப்பை (கொலஸ்ட்ரால்) குறைக்கும் மருந்து; பக்கவாதம், மாரடைப்பு வாய்ப்பைக் குறைக்க உதவுகிறது.",
  },
  rosuvastatin: {
    en: "A medicine that lowers cholesterol (fats) in the blood, which helps lower the chance of a stroke or heart attack.",
    ta: "இரத்தத்தில் உள்ள கொழுப்பை (கொலஸ்ட்ரால்) குறைக்கும் மருந்து; பக்கவாதம், மாரடைப்பு வாய்ப்பைக் குறைக்க உதவுகிறது.",
  },
  amlodipine: {
    en: "A medicine that lowers blood pressure by relaxing the blood vessels.",
    ta: "இரத்தக் குழாய்களைத் தளர்த்தி இரத்த அழுத்தத்தைக் குறைக்கும் மருந்து.",
  },
  telmisartan: {
    en: "A medicine that lowers blood pressure.",
    ta: "இரத்த அழுத்தத்தைக் குறைக்கும் மருந்து.",
  },
  losartan: {
    en: "A medicine that lowers blood pressure.",
    ta: "இரத்த அழுத்தத்தைக் குறைக்கும் மருந்து.",
  },
  metformin: {
    en: "A medicine that lowers blood sugar in type 2 diabetes.",
    ta: "டைப் 2 சர்க்கரை நோயில் இரத்தச் சர்க்கரையைக் குறைக்கும் மருந்து.",
  },
  glimepiride: {
    en: "A medicine that lowers blood sugar in type 2 diabetes by helping the body release more insulin.",
    ta: "உடல் அதிக இன்சுலின் சுரக்க உதவி, டைப் 2 சர்க்கரை நோயில் இரத்தச் சர்க்கரையைக் குறைக்கும் மருந்து.",
  },
  pantoprazole: {
    en: "A medicine that reduces the amount of acid the stomach makes.",
    ta: "வயிற்றில் அமிலம் சுரப்பதைக் குறைக்கும் மருந்து.",
  },
  levothyroxine: {
    en: "A thyroid hormone, given when the thyroid gland does not make enough on its own.",
    ta: "தைராய்டு சுரப்பி போதுமான ஹார்மோன் சுரக்காதபோது கொடுக்கப்படும் தைராய்டு ஹார்மோன் மருந்து.",
  },
  cholecalciferol: {
    en: "Vitamin D3, a vitamin supplement.",
    ta: "வைட்டமின் D3 சத்து மருந்து.",
  },
  paracetamol: {
    en: "A medicine that relieves pain and fever.",
    ta: "வலி மற்றும் காய்ச்சலைக் குறைக்கும் மருந்து.",
  },
};

// ---------- 2. Instruction codes ----------

const SLOT_NAMES: Record<Lang, { three: string[]; four: string[] }> = {
  en: { three: ["in the morning", "in the afternoon", "at night"], four: ["in the morning", "in the afternoon", "in the evening", "at night"] },
  ta: { three: ["காலை", "மதியம்", "இரவு"], four: ["காலை", "மதியம்", "மாலை", "இரவு"] },
};

const TIMES: Record<Lang, (n: number) => string> = {
  en: (n) => (n === 1 ? "once a day" : n === 2 ? "twice a day" : `${n} times a day`),
  ta: (n) => `நாளுக்கு ${n} முறை`,
};

/** Codes doctors write, matched as whole words in the frequency or the document line. Order = display order. */
const CODES: { re: RegExp; en: string; ta: string; count?: number }[] = [
  { re: /\b(OD|QD)\b|once daily|once a day/i, en: "once a day", ta: "நாளுக்கு 1 முறை", count: 1 },
  { re: /\b(BD|BID)\b|twice daily|twice a day/i, en: "twice a day", ta: "நாளுக்கு 2 முறை", count: 2 },
  { re: /\b(TDS|TID)\b|thrice daily/i, en: "three times a day", ta: "நாளுக்கு 3 முறை", count: 3 },
  { re: /\bQID\b/i, en: "four times a day", ta: "நாளுக்கு 4 முறை", count: 4 },
  { re: /\bHS\b|at bed ?time/i, en: "at bedtime", ta: "தூங்கும் முன்" },
  { re: /\b(SOS|PRN)\b|when needed|if needed/i, en: "only when needed", ta: "தேவைப்படும்போது மட்டும்" },
  { re: /\bSTAT\b/i, en: "straight away, one time", ta: "உடனே, ஒரு முறை" },
  { re: /\bAC\b|before (food|meals?)/i, en: "before food", ta: "உணவுக்கு முன்" },
  { re: /before breakfast/i, en: "before breakfast", ta: "காலை உணவுக்கு முன்" },
  { re: /\bPC\b|after (food|meals?)/i, en: "after food", ta: "உணவுக்குப் பின்" },
  { re: /once (a|per) week|weekly/i, en: "once a week", ta: "வாரத்திற்கு 1 முறை" },
];

const NUM = String.raw`(\d+(?:\.\d+)?|½|1½)`;
const SLOTS_RE = new RegExp(String.raw`^\s*${NUM}\s*-\s*${NUM}\s*-\s*${NUM}(?:\s*-\s*${NUM})?\s*$`);
const num = (s: string) => (s === "½" ? 0.5 : s === "1½" ? 1.5 : Number(s));
const show = (n: number) => (n === 0.5 ? "½" : n === 1.5 ? "1½" : String(n));

/**
 * "0-0-1" + "Tab. Atorvastatin 40 mg HS" -> "1 at night, once a day · at bedtime".
 * Returns null when nothing is written (most pharmacy bills).
 */
export function decodeFrequency(frequency: string, sourceText: string, lang: Lang): string | null {
  const parts: string[] = [];
  let count: number | null = null;

  const m = frequency.match(SLOTS_RE);
  if (m) {
    const values = m.slice(1).filter((v) => v !== undefined).map(num);
    const names = values.length === 4 ? SLOT_NAMES[lang].four : SLOT_NAMES[lang].three;
    const taken = values.map((v, i) => ({ v, name: names[i] })).filter((x) => x.v > 0);
    if (taken.length > 0) {
      count = taken.length;
      const list = taken.map((x) => (lang === "en" ? `${show(x.v)} ${x.name}` : `${x.name} ${show(x.v)}`));
      parts.push(`${list.join(lang === "en" ? ", " : ", ")} (${TIMES[lang](count)})`);
    }
  }

  const text = `${frequency} ${sourceText}`;
  for (const c of CODES) {
    if (!c.re.test(text)) continue;
    if (c.count !== undefined && count !== null) continue; // "1-0-1" already says twice a day
    if (c.count !== undefined) count = c.count;
    const label = c[lang];
    if (!parts.includes(label)) parts.push(label);
  }
  return parts.length ? parts.join(" · ") : null;
}

// ---------- 3. History in his records ----------

const TYPE_LABEL: Record<Lang, Record<MedicalRecord["type"], string>> = {
  en: { discharge_summary: "discharge summary", prescription: "prescription", lab_report: "lab report", pharmacy_bill: "pharmacy bill", other: "record" },
  ta: { discharge_summary: "டிஸ்சார்ஜ் அறிக்கை", prescription: "மருந்துச் சீட்டு", lab_report: "பரிசோதனை அறிக்கை", pharmacy_bill: "மருந்தகப் பில்", other: "பதிவு" },
};

const CHANGE = {
  en: {
    first: "First time in the records",
    same: "Same dose continued",
    dose: (a: string, b: string) => `Dose changed: ${a} → ${b}`,
    timing: (a: string, b: string) => `Timing changed: ${a} → ${b}`,
    bought: (n: string | null) => (n ? `Bought ${n}` : "Bought"),
    mentioned: "Mentioned",
  },
  ta: {
    first: "பதிவுகளில் முதல் முறை",
    same: "அதே அளவு தொடர்கிறது",
    dose: (a: string, b: string) => `அளவு மாற்றம்: ${a} → ${b}`,
    timing: (a: string, b: string) => `நேர மாற்றம்: ${a} → ${b}`,
    bought: (n: string | null) => (n ? `${n} வாங்கப்பட்டது` : "வாங்கப்பட்டது"),
    mentioned: "குறிப்பிடப்பட்டுள்ளது",
  },
};

const DISCLAIMER: Record<Lang, string> = {
  en: "For understanding only. Don't start, stop or change any medicine without asking his doctor.",
  ta: "புரிந்துகொள்ள மட்டுமே. மருத்துவரிடம் கேட்காமல் எந்த மருந்தையும் தொடங்கவோ, நிறுத்தவோ, மாற்றவோ வேண்டாம்.",
};

const PRESCRIBING: MedicalRecord["type"][] = ["prescription", "discharge_summary"];
const dateOf = (r: MedicalRecord) => r.record_date ?? "";

/** Build the panel for one medicine from the confirmed records. Pure function: no network, no AI. */
export function buildMedicineInfo(records: MedicalRecord[], generic: string, lang: Lang = "en"): MedicineInfo {
  const confirmed = records
    .filter((r) => r.status === "confirmed")
    .sort((a, b) => dateOf(a).localeCompare(dateOf(b)) || a.created_at.localeCompare(b.created_at));
  const c = CHANGE[lang];

  const history: MedicineHistoryItem[] = [];
  let last: { dose: string; frequency: string } | null = null; // last prescribing entry
  for (const r of confirmed) {
    for (const m of r.extracted.medicines) {
      if (!sameGeneric(m.generic, generic)) continue;
      let change: string;
      if (r.type === "pharmacy_bill") {
        const qty = m.source_text.match(/[x×]\s*(\d+)/i)?.[1] ?? null;
        change = c.bought(qty);
      } else if (PRESCRIBING.includes(r.type)) {
        if (!last) change = c.first;
        else if (normalizeDose(last.dose) !== normalizeDose(m.dose)) change = c.dose(last.dose, m.dose);
        else if (last.frequency && m.frequency && last.frequency !== m.frequency) change = c.timing(last.frequency, m.frequency);
        else change = c.same;
        last = { dose: m.dose, frequency: m.frequency };
      } else {
        change = c.mentioned;
      }
      history.push({
        record_id: r.id,
        provider: r.provider,
        record_date: r.record_date,
        record_type: r.type,
        type_label: TYPE_LABEL[lang][r.type],
        name_as_written: m.name,
        dose: m.dose,
        frequency: m.frequency,
        how_to_take: decodeFrequency(m.frequency, m.source_text, lang),
        change,
        source_text: m.source_text,
      });
    }
  }

  // Current entry and dose-mismatch gap come from the same rules as the visit summary (rules 1 and 2).
  const summary = buildSummary(confirmed, "new_specialist", lang);
  const cur = summary.medicines.find((m) => sameGeneric(m.generic, generic));
  const gap = summary.gaps.find((g) => g.kind === "dose_mismatch" && sameGeneric(g.medicine, generic));
  const about = ABOUT[generic.trim().toLowerCase()];

  return {
    generic: cur?.generic ?? history[0]?.name_as_written ?? generic.trim(),
    about: about ? { text: about[lang], source: SOURCE[lang] } : null,
    current: cur
      ? {
          name_as_written: cur.name,
          dose: cur.dose,
          frequency: cur.frequency,
          how_to_take: decodeFrequency(cur.frequency, cur.source_text, lang),
          provider: cur.provider,
          record_date: cur.record_date,
          source_text: cur.source_text,
        }
      : null,
    attention: gap ? { message: gap.message, question: gap.question } : null,
    history,
    disclaimer: DISCLAIMER[lang],
  };
}
