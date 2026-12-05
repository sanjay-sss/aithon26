# Data functions for the screens (`lib/api-client.ts`)

For whoever builds the app screens. Import these functions; don't write `fetch` or Supabase code in a screen.
Types are in `lib/types.ts`. Live site: https://aithon26.vercel.app (all of this works there today).

```ts
import { getRecords, extractRecord, saveRecord, getSummary, createShare, askChat, getShare } from "@/lib/api-client";
```

| Function | Returns | Screen | Typical time |
|---|---|---|---|
| `getRecords()` | `MedicalRecord[]`, newest first | Records | < 1 s |
| `extractRecord(file, note?)` | `ExtractResult` (the AI's reading + `photo`) | Add record | 3–10 s, sometimes 20+ s |
| `saveRecord(draft, status)` | the saved `MedicalRecord` | Review | 1–2 s |
| `getSummary(visitType, lang)` | `Summary` | Visit | 1–2 s |
| `createShare(visitType)` | `{ code, url, expires_at }` | Share | 1–2 s |
| `askChat(question, lang)` | `{ answer, record_ids }` | Chat | 2–8 s |
| `getShare(code)` | snapshot, or `null` if expired/unknown | Doctor view | < 1 s |

## Rules for every screen

- **Errors:** every function throws an `Error` when something fails. Catch it and show `t.common.tryAgain`. Log `err.message` to the console; don't show it to the user.
- **Loading:** always show a loading state and disable the button while waiting, so nobody taps twice.
- **Not ready yet?** Use `MOCK_RECORDS` / `MOCK_SUMMARY` from `lib/mock.ts` (same types) and swap later.
- **AI quota is limited** (free tier). `extractRecord` and `askChat` use it; test them only a few times. The other functions use no AI.

---

## `getRecords(): Promise<MedicalRecord[]>`

All records, newest `record_date` first.

```ts
type MedicalRecord = {
  id: string;
  provider: string;            // "Sri Ranga Neuro Clinic"
  type: RecordType;            // "discharge_summary" | "prescription" | "lab_report" | "pharmacy_bill" | "other"
  record_date: string | null;  // "2026-10-08"
  language: "en" | "ta";
  extracted: Extracted;        // medicines, conditions, allergies, tests, follow_up
  status: "confirmed" | "ai_read";  // ai_read = badge "Not yet checked"
  caregiver_note?: string | null;   // show as "Added by Lakshmi"; may be missing until the C18 column exists
  photo_path: string | null;
  created_at: string;
};
```

Header text: `n = records.length`, `p = new Set(records.map(r => r.provider)).size` → "5 records · 5 providers".

## `extractRecord(file, caregiverNote?): Promise<ExtractResult>`

Send the photo from `<input type="file" accept="image/*" capture="environment">`. The function shrinks it to a 1600 px JPEG itself; don't resize it first. **Nothing is saved yet.**

```ts
type ExtractResult = {
  provider: string | null;     // null = AI couldn't read it; let the caregiver type it
  type: RecordType;
  record_date: string | null;  // "2026-11-25"
  language: "en" | "ta";
  extracted: Extracted;
  photo: Blob;                 // the resized photo: pass it on to saveRecord
};
```

- `caregiverNote` (optional, e.g. "Neurology follow-up, Dr. Ranganathan") only helps the AI with provider, type or date. The document always wins.
- `extracted.medicines[i].generic === null` means the AI wasn't sure. Show an empty, highlighted input with `review.genericPlaceholder` and the label "Needs checking". Never suggest a value.
- Every item has `source_text` (exactly as written, Tamil stays Tamil). Show it small under the item.

## `saveRecord(draft, status): Promise<MedicalRecord>`

Called by the review screen. `status: "confirmed"` (the **Confirm** button) means the summary, share and chat use it. `"ai_read"` (**Save for later**) shows it as "Not yet checked".

```ts
type RecordDraft = {
  provider: string;            // required; empty becomes "Provider not stated"
  type: RecordType;
  record_date: string | null;  // "YYYY-MM-DD"
  language: "en" | "ta";
  extracted: Extracted;        // after the caregiver's edits
  caregiver_note?: string | null;
  photo?: Blob | null;         // from extractRecord; stored privately, never shown to doctors
};
```

Typical review screen:

```ts
const result = await extractRecord(file, note);              // step A
const [draft, setDraft] = useState<RecordDraft>({ ...result, provider: result.provider ?? "", caregiver_note: note });
// ...caregiver edits draft...
await saveRecord(draft, "confirmed");                         // step B
router.push("/records");
```

## `getSummary(visitType, language): Promise<Summary>`

`visitType`: `"new_specialist" | "emergency" | "follow_up"`. Built in code from **confirmed** records only. In Tamil, labels and gap messages are Tamil; names, doses and source text stay as recorded.

| Field | Show as |
|---|---|
| `gaps[]` | Gaps block. Each has `message`; `dose_mismatch` also has `prescribed` + `later`; `missing_follow_up_test` has `follow_up` |
| `medicines[]` | `generic` + `dose` · `frequency`, with `name` (as written) underneath if different. In Emergency, items with `high_attention: true` go under "Blood thinners and insulin on record", the rest under "Other current medicines" (C16) |
| `needs_checking[]` | Medicines with no generic yet, label "Generic name not confirmed" |
| `conditions[]`, `allergies[]`, `key_tests[]`, `follow_ups[]` | Lists. `allergies` empty means "No allergy recorded in any checked record." |
| `last_discharge` | Emergency only |
| `not_yet_checked[]` | "Not yet checked: provider (date)…" note |

Every item carries a source: `record_id`, `provider`, `record_date`, `source_text`. Use `<Cited>` from `components/ui/Cited.tsx`.
Working example: `app/visit/page.tsx`.

## `createShare(visitType): Promise<ShareResponse>`

```ts
{ code: "lSoT1LFU", url: "https://aithon26.vercel.app/d/lSoT1LFU", expires_at: "2026-12-06T07:59:00Z" }
```

- **Only call it after the caregiver taps Share on the consent screen (C1).**
- Make the QR with `QRCode.toDataURL(url)` from the `qrcode` package.
- Show the expiry in IST (`timeZone: "Asia/Kolkata"`).
- The share is an English snapshot made at that moment. Later edits don't change it.

Working example: `app/share/page.tsx`.

## `askChat(question, language): Promise<ChatResponse>`

```ts
{ answer: "Appa takes Clopidogrel 75 mg in the morning (Sri Ranga Neuro Clinic, 8 Oct 2026)…", record_ids: ["0000…0003"] }
```

- The answer is in the requested language, with (provider, date) after each fact.
- Advice questions ("Should he stop the statin?") return the fixed no-advice reply. Questions with no answer return "Not in the records." In both cases `record_ids` is `[]`.
- Use `record_ids` to show source chips: look the ids up in `getRecords()`.

## `getMedicineInfo(generic, language): Promise<MedicineInfo>`

"About this medicine", for the ✨ button next to each medicine. Pass `medicine.generic` from the summary. No AI, under 1 s, always the same answer. Type: `MedicineInfo` in `lib/medicine.ts`.

```ts
{
  generic: "Atorvastatin",
  about: { text: "A medicine that lowers cholesterol (fats) in the blood…", source: "General information, simplified from MedlinePlus…" } | null,
  current: { name_as_written, dose: "80 mg", frequency: "0-0-1", how_to_take: "1 at night (once a day)", provider, record_date, source_text } | null,
  attention: { message: "Atorvastatin: 80 mg on the Sri Ranga… 40 mg on the bill… The doses differ.", question } | null,
  history: [ // oldest first
    { record_id, provider, record_date, record_type, type_label: "prescription", name_as_written, dose, frequency,
      how_to_take: "1 at night (once a day) · at bedtime" | null, change: "Dose changed: 40 mg → 80 mg", source_text }
  ],
  disclaimer: "For understanding only. Don't start, stop or change any medicine without asking his doctor."
}
```

- `about: null` means the medicine is not in our fixed list: hide that part (don't fill it in another way).
- `how_to_take: null` means nothing was written (most bills): hide it.
- Always show `disclaimer`. All text is already in the requested language (en/ta).
- Caregiver screens only, not the doctor view.

## `transcribeAudio(audio, language): Promise<string>`

Voice input. Most screens don't call this directly: put `<MicButton value={text} onChange={setText} maxLength={500} />` next to a text box (`components/ui/MicButton.tsx`). It records until the user taps stop (60 s at most), sends the recording to `/api/transcribe` (Groq Whisper, with Gemini as backup) and adds the words to the box for the user to check. Returns `""` when nobody spoke. Takes 1–4 s. The audio is not stored. Used in chat, the record note, and "Add an event".

## `getShare(code): Promise<SharedSnapshot>`

For the doctor view, `app/d/[code]/page.tsx`. It works in a server component.

```ts
{ visit_type, summary: Summary, expires_at } | null   // null → "Link expired" screen
```

It throws only on a connection problem; show "Could not load this summary" then.

---

### Try it without the UI

```bash
curl -s -X POST https://aithon26.vercel.app/api/summary -H "Content-Type: application/json" -d '{"visit_type":"emergency","language":"en"}'
curl -s -X POST https://aithon26.vercel.app/api/chat    -H "Content-Type: application/json" -d '{"question":"Any allergies?","language":"en"}'
```

Questions or a broken function: tell Sanjay (`lib/api-client.ts`) or Imaan (`app/api/*`).
