# AITHON26 – UNIFIED PLAN v4 (Healthcare: Medical History Across Providers) · Team Tentellect

> One source of truth for the team and every Claude session. Work on the `sprint` branch; only edit files you own (FILE OWNERSHIP below).
> v4 = generic medicine names, chatbot on confirmed records only, open demo access stated, doctor-view banner, one shared summary builder, enum normalisation in code, no-advice wording in the UI, strict 14:00 checkpoint.
> **Repo differences from the pasted plan (keep these):** the env var is `NEXT_PUBLIC_SUPABASE_ANON_KEY` (what the code and Vercel use); the SQL first drops the old `notes` table; the fixed chat replies live in `lib/prompts.ts` (`NO_ADVICE_REPLY`, `NOT_IN_RECORDS_REPLY`).

## WHY WE WIN
5 teams picked Healthcare. Most will show "upload records → AI summary → QR". The brief says *an upload screen alone does not demonstrate the full task.*
Our position: **ready before, trusted during.** Nobody can organise a file in an emergency, so the caregiver prepares calmly beforehand and every fact is **cited to its source record**.
**Pitch hook:** *"In an emergency you can't organise a file. So we make sure it's already organised, and every fact can be checked."*
**First judge question, answered:** "Record storage and health IDs already exist at scale: Eka, DRiefcase, ABHA. Turning scattered records into a checked, visit-specific, source-cited view for one consultation is a separate workflow problem. That's what we solve, in Tamil for the family and English for the doctor."

## PRODUCT
A caregiver's app to collect a patient's paper records from different hospitals/clinics, prepare the right history for any visit, ask questions in Tamil or English, and share a 1-page summary with the doctor by QR.
All demo data is SYNTHETIC. No diagnosis or treatment advice – ever. **The app never advises starting, stopping or changing any medicine.**

## DEMO STORY
Lakshmi takes her father Ramesh (68, stroke survivor, diabetic) to a new neurologist. Records: Govt hospital discharge summary, clinic prescriptions, lab report, pharmacy bill. Then: switch to "Emergency", ask the chatbot in Tamil, doctor scans QR.

**Demo beats (90 seconds):**
1. Records list: 5 confirmed records from 5 different providers (hospital, 2 clinics, lab, pharmacy).
2. Add the Tamil clinic prescription by photo → AI reads it → Lakshmi confirms.
3. Visit summary (New specialist): one clean medicine list in generic names, each item cited; **gap flags** appear (dose mismatch between brand "Atorva 40" on the bill and "Atorvastatin 80" on the prescription; missing follow-up test).
4. Switch to **Emergency**: the allergy that was only in the Tamil record now shows at the top. (Before step 2 the summary flagged "no allergy recorded anywhere".)
5. Ask in Tamil: "அப்பா என்ன மாத்திரை சாப்பிடுகிறார்?" ("What tablets does Appa take?") → answer with sources. Ask "Should he stop the statin?" → the fixed reply: "This app doesn't advise starting, stopping or changing medicines. Please ask his doctor."
6. Doctor scans the QR → English one-pager with the SYNTHETIC banner and expiry time → tap a fact to see provider, date and source text.

## CORE
0. **Landing** – no login; one demo caregiver + one patient (Ramesh's name, age, blood group, emergency contact hard-coded in `lib/patient.ts`)
1. **Records** – pre-loaded + Add record: photo → AI reads (English or Tamil doc) → caregiver checks & saves
   - Resize the photo in the browser to ~1600px JPEG before upload (Vercel rejects bodies over 4.5 MB).
   - The review screen has a **"generic name"** field per medicine for the caregiver to fill or fix (AI returns `generic: null` when unsure).
2. **Visit summary** – choose visit type (New specialist / Emergency / Follow-up); medicines, conditions, allergies, key tests, each cited to its source; gaps flagged
   - Built from **confirmed** records only. Any `ai_read` record is listed as "not yet checked".
   - Gaps are computed **in code** by the SUMMARY RULES below.
   - Medicines show as **generic name + dose**, with the name as written (brand) underneath.
   - **Emergency order:** allergies → blood thinners and insulin on record (hard-coded list) → all current medicines → conditions → last discharge → key tests → emergency contact. Ordering of recorded facts, not advice.
   - **It must not look like triage.** No red/amber severity colours, no scores, no "risk" words. See UI WORDING.
3. **Share** – QR (`qrcode` npm package) + link that expires in 24h. The share stores a self-contained **English** summary snapshot.
4. **Doctor view** – `/d/[code]`, read-only, English. Shows "Link expired" after 24h.
   - Each item shows provider + date; tap shows `source_text`. All of it comes from the snapshot.
   - Fixed banner on the page: **"SYNTHETIC DEMO DATA – not a real patient"**, plus "Link expires: 6 Dec 2026, 11:47 AM" (from `expires_at`, shown in IST). Same footer as the summary.

## EXTRAS (after the core works)
5. Tamil / English switch on caregiver screens (all screen text in `lib/strings.ts`); summary for family in Tamil
6. "Ask your records" chatbot – answers only from **confirmed** records (same source as the summary; `ai_read` records are never used), shows the source, refuses medical advice. Permanent line above the input box (see UI WORDING).
7. (stretch: start only if 5–6 are done before 15:00) Voice input in Tamil (Sarvam AI). Never on the live demo path; typed Tamil is the demo.

## NOT BUILDING
Login, multiple patients, access log, ABHA import, record photos in the doctor view (pitch as next steps)

## BUILT TO EXTEND
Core = **records → extracted facts (with source) → visit-type templates → shares**. A new visit type = a new template. A new language = a strings file. ABHA / lab emails = another way records arrive. Nothing gets rebuilt. Say this in the pitch.

## UI WORDING (exact English; Tamil versions go in `lib/strings.ts`)
| Where | Text |
|---|---|
| Emergency section label | Blood thinners and insulin on record |
| Footer on every summary + doctor view | Recorded facts from the documents listed. For the treating doctor to interpret. |
| Doctor view banner | SYNTHETIC DEMO DATA – not a real patient |
| Doctor view expiry | Link expires: {date, time IST} |
| Above chat input (permanent) | Answers come only from Ramesh's checked records. This app never advises starting, stopping or changing medicines. |
| Chat: medical-advice question | `NO_ADVICE_REPLY` in `lib/prompts.ts` |
| Chat: not in records | `NOT_IN_RECORDS_REPLY` in `lib/prompts.ts` |
| Medicines with no generic | Needs checking |
| `ai_read` records | Not yet checked |

Never use: "high-attention", "risk", "danger", "critical", red/amber severity colours, scores.

## DATA (Supabase) – Imaan pastes into SQL Editor
```sql
drop table if exists public.notes;  -- old starter demo table

create table public.records (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  type text not null,                    -- discharge_summary | prescription | lab_report | pharmacy_bill | other
  record_date date,
  photo_path text,                       -- path in storage bucket 'records'
  language text not null default 'en' check (language in ('en','ta')),
  extracted jsonb not null default '{}', -- {medicines, conditions, allergies, tests, follow_up}
  status text not null default 'ai_read' check (status in ('ai_read','confirmed')),
  created_at timestamptz not null default now()
);

create table public.share_links (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,             -- generated in /api/share
  visit_type text not null check (visit_type in ('new_specialist','emergency','follow_up')),
  summary jsonb not null,                -- self-contained English snapshot
  expires_at timestamptz not null default now() + interval '24 hours',
  created_at timestamptz not null default now()
);

alter table public.records enable row level security;
alter table public.share_links enable row level security;

-- Demo only (no login, synthetic data): the publishable key can read/write records.
create policy "demo read records"   on public.records for select to anon, authenticated using (true);
create policy "demo add records"    on public.records for insert to anon, authenticated with check (true);
create policy "demo update records" on public.records for update to anon, authenticated using (true) with check (true);

-- Anyone can create a share, but nobody can list shares.
create policy "demo create share" on public.share_links for insert to anon, authenticated with check (true);

-- Doctor view reads ONE unexpired share by code, nothing else.
create or replace function public.get_share(p_code text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('visit_type', visit_type, 'summary', summary, 'expires_at', expires_at)
  from public.share_links where code = p_code and expires_at > now();
$$;
grant execute on function public.get_share(text) to anon, authenticated;

-- Storage bucket for record photos
insert into storage.buckets (id, name, public) values ('records', 'records', false)
on conflict (id) do nothing;
create policy "demo upload record photos" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'records');
create policy "demo read record photos" on storage.objects for select to anon, authenticated
  using (bucket_id = 'records');
```
- `share_links` has no select policy, so in `/api/share` insert **without** `.select()` (use the code you generated).

> ⚠ **Demo access is wide open.** With these policies anyone with the public (publishable) key can read and write records, and record photos are readable by anyone. The bucket being "private" doesn't help without login. Acceptable only because every record is synthetic. **Never load real patient data into this build.**
> Pitch (slide 7): say this plainly. Next step: per-user access — login, `owner = auth.uid()` RLS on every table, signed URLs for photos, consent-scoped shares.

## Extracted JSON (locked in `lib/types.ts`)
```json
{
  "medicines":  [{ "name": "Atorva", "generic": "Atorvastatin", "dose": "40 mg", "frequency": "0-0-1", "source_text": "..." }],
  "conditions": [{ "name": "Ischemic stroke", "source_text": "..." }],
  "allergies":  [{ "name": "Penicillin (rash)", "source_text": "..." }],
  "tests":      [{ "name": "LDL", "panel": "Lipid profile", "value": "142", "unit": "mg/dL", "date": "2026-09-10", "source_text": "..." }],
  "follow_up":  [{ "kind": "test", "test_name": "Lipid profile", "text": "Repeat lipid profile after 6 weeks", "source_text": "..." },
                 { "kind": "visit", "test_name": null, "text": "Review in neurology OPD after 6 weeks", "source_text": "..." }]
}
```
- Values in English; `source_text` copied as written (Tamil stays Tamil).
- `medicines.name` = as written (brand or generic); `medicines.generic` = generic name in English, written by the AI (Ecosprin → Aspirin, Clopilet → Clopidogrel, Atorva → Atorvastatin). If unsure, the AI sets `generic: null` and the caregiver fills it in on the review screen.
- `follow_up.kind` = `"test"` | `"visit"`; `test_name` only for tests.
- `tests.panel` and `follow_up.test_name` use **one fixed panel list**: `Lipid profile`, `HbA1c`, `Blood sugar`, `CBC`, `Kidney function`, `Liver function`, `Thyroid`, `Urine routine`, `Other`. That's how "Repeat lipid profile" links to a test named "LDL".
- **Don't trust the AI's spelling:** `lib/normalize.ts` (done) — call `normalizeExtractResponse(raw)` in `/api/extract` before returning/saving, and `normalizeExtracted(extracted)` again when the caregiver saves edits:
  - panel / test_name: case-insensitive match to the list (`"lipid Profile"` → `Lipid profile`); no match → `Other`.
  - generic: trimmed, spaces collapsed, Title Case; compare with `sameGeneric(a, b)` (case-insensitive).
  - kind: anything other than test/visit → visit. Also cleans `type`, `language` and dates (non-`YYYY-MM-DD` → null).
  - Doses: compare with `normalizeDose()` ("40 mg" = "40mg").

## SUMMARY RULES (code in `lib/summary.ts`, not AI)
All rules use **confirmed** records only and match medicines on **`generic`**, never on `name`.
1. **Current medicine:** per generic, the latest dated record of type `prescription` or `discharge_summary` defines the current dose. Older ones = history.
2. **Dose mismatch:** flag only when a record dated **after** that latest prescription (e.g. a pharmacy bill) shows a **different dose** for the same generic (`normalizeDose`). A normal change between prescriptions (Metformin 500 → 1000 mg) is **not** flagged. Brand vs generic ("Ecosprin" vs "Aspirin 75") never causes a miss or a double flag.
3. **Missing follow-up test:** for each `follow_up` with `kind = "test"`, flag if no `lab_report` dated after the follow-up's record has a test with `panel = test_name`. Visit follow-ups are listed, not flagged.
4. **No allergy recorded:** flag if no confirmed record has any allergy.
5. **Blood thinners and insulin:** `isHighAttention(generic)` in `lib/high-attention.ts`, Emergency ordering only. List: Clopidogrel, Aspirin, Ticagrelor, Prasugrel, Warfarin, Acenocoumarol, Apixaban, Rivaroxaban, Dabigatran, Heparin, Enoxaparin, any Insulin.
6. **Not yet checked:** list `ai_read` records by provider/date; exclude their contents from the summary **and the chatbot**.
7. **Missing generic:** a medicine with `generic = null` goes in `needs_checking` and is skipped by rules 1–2 until the caregiver fills it in.

Gap messages state facts only (both values, both sources). No "you should…", no advice.

## APIs (`app/api/*/route.ts`, each calls `await connection()`)
- **One summary builder:** `lib/summary.ts` exports `buildSummary(records, visitType): Summary`. `/api/summary` and `/api/share` both call it, so they can't drift. `lib/records.ts` exports `getConfirmedRecords()` (and the `ai_read` list), used by `/api/summary`, `/api/share` and `/api/chat`.
- `POST /api/extract` `{ imageBase64, mimeType }` → `ExtractResponse`:
  `normalizeExtractResponse(await askAIJson<unknown>(EXTRACT_PROMPT, EXTRACT_SYSTEM, { base64: imageBase64, mimeType }))`
- `POST /api/summary` `{ visit_type, language }` → `buildSummary(...)` → `Summary` (`medicines`, `needs_checking`, `conditions`, `allergies`, `key_tests`, `follow_ups`, `last_discharge`, `gaps`, `not_yet_checked`). Every item carries `record_id`, `provider`, `record_date`, `source_text`; gaps carry the items they compare. Tamil wording (optional): `TRANSLATE_SUMMARY_SYSTEM` + `translateSummaryPrompt()`.
- `POST /api/share` `{ visit_type }` → `{ code, url, expires_at }`; `buildSummary(...)` in English, saved as the snapshot, expires in 24h. The doctor view reads only the snapshot through `get_share` and cannot look up `record_id`s.
- `POST /api/chat` `{ question, language }` → `{ answer, record_ids }`; `getConfirmedRecords()` only; `CHAT_SYSTEM` + `chatPrompt()`; fixed replies `NOT_IN_RECORDS_REPLY` / `NO_ADVICE_REPLY`.
- `/d/[code]` – page (`app/d/[code]/page.tsx`); calls `supabase.rpc('get_share', { p_code })`; SYNTHETIC banner, expiry time, footer.

Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `GEMINI_API_KEY` (or `ANTHROPIC_API_KEY`). Set on Vercel too.

## SYNTHETIC RECORDS – Ramesh, 68 (fictional providers; Sarvesh owns)
| # | Record | Provider (fictional) | Date | Key content (as written → generic) | Triggers |
|---|---|---|---|---|---|
| 1 | Discharge summary | Kovai Government Hospital | 2026-08-14 | Ischemic stroke; HTN; T2DM; **Clopilet 75 mg (→ Clopidogrel)**, Atorvastatin 40 mg, Amlodipine 5 mg, Metformin 500 mg BD; follow-up visit: neurology after 6 weeks | Brand → generic |
| 2 | Lab report | Annai Diagnostics | 2026-09-10 | HbA1c 8.4 % (HbA1c); LDL 142 mg/dL (Lipid profile); creatinine normal (Kidney function) | – |
| 3 | Neurologist prescription (handwritten style) | Sri Ranga Neuro Clinic | 2026-10-08 | **Atorvastatin 80 mg** 0-0-1; Clopidogrel 75 mg; "Repeat lipid profile after 6 weeks" | Rule 3: no lipid report after 08 Oct |
| 4 | Diabetologist prescription | Kovai Diabetes Care | 2026-11-03 | Metformin 1000 mg BD, Glimepiride 1 mg | Rule 2: Metformin 500→1000 **not** flagged |
| 5 | Pharmacy bill | Sri Murugan Medicals | 2026-11-20 | **Atorva 40 mg** ×30 (→ Atorvastatin), Clopilet 75 mg, Glycomet 1000 mg (→ Metformin) | Rule 2: brand matched by generic, 40 vs 80 → flagged |
| 6 | Clinic prescription **in Tamil** | Local clinic, Peelamedu | 2026-11-25 | Cough syrup (Syp. Ascoril → AI returns `generic: null`); **பென்சிலின் ஒவ்வாமை** (penicillin allergy) | Rule 4 clears once confirmed; rule 7 shows the "generic name" field |

Records 1–5 pre-loaded as confirmed; #6 added live in the demo. Clopidogrel (#1, #3, #5) shows first under "Blood thinners and insulin on record" in Emergency. `lib/mock.ts` mirrors this table.
Demo tip for #6: Lakshmi types a generic for the syrup on the review screen (or leave it and it shows under "Needs checking"). Tested: the AI reads #6 in ~7 s and finds the allergy.

## WHO DOES WHAT
- **Sanjay (tech lead):** types & API contract, `askAIWithImage`/`askAIJson`, `lib/normalize.ts`, AI prompts, merging, unblocking
- **Imaan (backend):** SQL + bucket, `lib/records.ts`, `lib/summary.ts` (SUMMARY RULES), `/api/extract`, `/api/summary`, `/api/share`, `/api/chat`, doctor-view data, demo data. Later: deploys, phone QA, backup video. **Heaviest load: if behind at 14:00, Sanjay takes `/api/chat`.**
- **Naveen (UI – public + language):** landing, shared look, doctor view (banner, expiry, footer), `lib/strings.ts` (Tamil/English, incl. UI WORDING)
- **Dinesh (UI – caregiver):** records list, add & review (photo resize + "generic name" field), visit summary + visit-type selector (no triage styling), share/QR, chatbot screen (with the permanent no-advice line)
- **Sarvesh (BA + pitch):** the 6 synthetic records, Tamil test questions, test script, "why not ABHA / Fluent" slide, measures, pitch

## FILE OWNERSHIP (avoid merge conflicts)
| Path | Owner |
|---|---|
| `lib/types.ts`, `lib/patient.ts`, `lib/high-attention.ts`, `lib/normalize.ts`, `lib/mock.ts`, `lib/ai.ts`, `lib/prompts.ts` | Sanjay |
| `app/api/**`, `lib/records.ts`, `lib/summary.ts`, `supabase/**`, `scripts/seed*` | Imaan |
| `app/page.tsx`, `app/layout.tsx`, `app/globals.css`, `app/d/**`, `components/ui/**`, `lib/strings.ts` | Naveen |
| `app/records/**`, `app/visit/**`, `app/share/**`, `app/chat/**`, `components/caregiver/**` | Dinesh |
| `docs/**` | Sarvesh / Sanjay |

## TIMELINE
| Time | Done |
|---|---|
| 11:50 | SQL + bucket run · `lib/types.ts` pushed · 6 synthetic docs ready · screens stubbed with mock JSON |
| 12:30 | Live on Vercel: landing + records list from DB + `/api/extract` on 1 doc |
| 14:00 | **Checkpoint:** core end to end: add record → confirm → visit summary → share QR → doctor view |
| 15:30 | Feature freeze: Tamil switch + chatbot in; voice only if done |
| 15:30–16:15 | Load demo data, phone QA, measure with 3–5 people, backup video |
| 16:15 | Pitch prep · 17:00 pitch |

**14:00 rule, enforced:** if the core path isn't solid end to end at 14:00, nobody starts an extra (Tamil switch, chatbot, voice) until it is. Everyone helps fix the core first. Hourly 5-minute sync.

## MEASURE (3–5 people at venue)
- Time to answer 5 doctor questions (allergies? blood thinner? current medicines? conditions? last discharge?): paper pile vs app
- Gaps caught ÷ gaps planted (3); chatbot answers correct & cited ÷ asked
- Tamil users completing the task without help
Report real numbers only; label anything projected.

## OUR EDGE vs ABHA / Eka / DRiefcase / Fluent Health
Storage and IDs exist at scale; we solve the next step: a summary built for THIS visit, cited to source; one clean medicine list across hospitals in generic names; gap flags; Tamil-first caregiver experience with a records chatbot; per-visit expiring share.

## PITCH OUTLINE (fit the organisers' time limit)
1. Problem, with the brief's evidence: 39.2% of chronic-disease outpatients left some or all records at home; 19.9% of brought records were illegible; only 32.8% covered diagnosis, medication, care advice and follow-up.
2. Lakshmi and Ramesh's story.
3. Insight: ready before, trusted during.
4. Live demo via QR (the 6 beats).
5. One diagram: records → facts with source → visit summary → expiring share.
6. What we measured (real numbers from the venue).
7. Real vs simulated + privacy/consent: synthetic data only; demo access is open (anyone with the public key can read/write records and see photos), which is why we use only synthetic data; 24h expiring, self-contained English snapshot; the app never advises on medicines.
8. Next: per-user access (login, owner-only RLS, signed photo URLs, consent-scoped shares), ABHA linking, more visit types, more languages. "Built in Coimbatore with Tamil prescriptions: if it works here, it works anywhere."

---

## CHANGE LOG (append-only)
Rules: never edit text above this section. Add new changes as new rows. Owners update only the **Status** of their own rows (Open → Done) and push.

### 12:45 · Privacy, consent, wording (Sarvesh)
| ID | Change | Owner | Status |
|---|---|---|---|
| C1 | **Consent step before the QR** (part of CORE 3 Share, not an extra): confirm screen → "Share" → only then create the share. Wording: C2. | Dinesh | Open |
| C2 | UI WORDING additions: **Title** "Share with a doctor?" · **Body** "You're sharing Ramesh's {visit type} summary: medicines, conditions, allergies and tests. The link works for 24 hours. Original photos are not shared." · **Button** "Share" · **Cancel** "Not now" | Naveen (strings) | Open |
| C3 | Add record screen, above upload: "Records you add are read by AI to pull out medicines, tests and allergies. You check everything before it's used." | Naveen (strings), Dinesh (screen) | Open |
| C4 | Wording: wherever we say "Tamil-first", read **"Tamil or English, whichever the family prefers"**. Records stay as written (mostly English), doctor view is English, family chooses Tamil or English. | Sarvesh (pitch) | Open |
| C5 | Record #6 Tamil image: SYNTHETIC stamp covers the date (தேதி: 25-11-2026). Move the stamp lower and re-test extraction twice. Keep rec6-english.png as backup. | Sanjay | Done |
| C6 | `normalizeDose("75")` must equal "75 mg" (record #3 says "Clopidogrel 75"), or record #3 is never extracted live. | Sanjay | Done |

### PRIVACY & CONSENT (privacy by design)
**Built today**
- Consent step before every share (C1).
- Minimisation: the doctor gets only the visit-specific English summary snapshot – never the raw photos or the full file.
- Limited access: share links expire after 24h; the doctor view reads one share by code and nothing else.
- Human confirmation: nothing AI-read reaches a summary, the chatbot or a doctor until the caregiver confirms it.
- Synthetic data only; database in Supabase Mumbai region.

**Say in the pitch (slide 7) as next steps**
- Whose data: the patient's. The caregiver acts on his behalf; production needs the patient's (or a legal guardian's) consent for the caregiver to manage records, aligned with ABDM consent flows.
- Per-user access: login, owner-only RLS, signed photo URLs, "Revoke now" on shares, a log of who viewed.
- AI processing: today synthetic data only (Gemini API). Production: paid/enterprise AI tier where records are never used for training, a data processing agreement, India-region processing where available, and clear notice that AI reads the records. The product stays a records tool – no clinical advice – which also matches the AI provider's use restrictions.
- Offline / printable Emergency card for places with no signal.
- India's DPDP Act 2023 and DPDP Rules 2025 are being phased in (consent managers from Nov 2026, most obligations from May 2027): built consent-first and ready for it. (Pitch-level; not a compliance claim.)

### 12:55 · Tech changes (Sanjay)
| ID | Change | Owner | Status |
|---|---|---|---|
| C7 | **Voice input dropped** (EXTRAS 7, Sarvam) – out of scope. Extras are only the Tamil switch and the chatbot (timeline and 14:00 rule too). Voice input and WhatsApp/SMS sharing go under NOT BUILDING / next steps. | Sanjay | Done |
| C8 | **AI is free: Gemini + Groq.** Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `GEMINI_API_KEY`, `GROQ_API_KEY` (Claude optional). Photos go Gemini → Groq, text/chat goes Groq → Gemini, automatic switch on rate limits or slowness (`lib/ai.ts`). Privacy slide: "Gemini and Groq APIs". | Sanjay | Done |
| C9 | **Removed out-of-scope code/config:** the generic `/api/ai` endpoint (it let anyone use our AI keys), Sarvam, the unused Supabase service-role key. | Sanjay | Done |
| C10 | **Tamil summary text needs no AI:** gap messages are written in Tamil in `lib/summary.ts` (`buildSummary(records, visitType, "ta")`). The doctor share is always English. | Sanjay | Done |
| C11 | Naveen: when replacing the landing page, drop the "AI test" box from `app/page.tsx` (its endpoint is gone). | Naveen | Open |
| C12 | Each teammate uses their **own free Gemini key** in their `.env.local`; the team key is for the live site only. | All | Open |

### 13:00 · Screens, flow, caregiver note (Sarvesh)
Priority: C13 + C1 + C3 are CORE (14:00 checkpoint). C14–C17 polish (cheap). C18 after core.

| ID | Change | Owner | Status |
|---|---|---|---|
| C13 | **Mockup → real screens. Don't build twice.** Reuse the /mockup components on the real routes (app/records, app/visit, app/share, app/chat, app/d) and wire them to /api/summary, /api/share, /api/chat, /api/extract. Keep /mockup working as a backup demo if live calls fail. | Naveen + Dinesh (UI), Imaan (APIs) | Open |
| C14 | **One-tap Emergency.** Home shows one big "Emergency" button + "Prepare for a visit" + "Add record" + "Ask". Emergency → Emergency summary → consent (C1) → QR. Skips the visit-type step. | Dinesh | Open |
| C15 | **Calmer caregiver summary** (New specialist / Follow-up only): gaps collapse into one chip "N things to check" (tap to expand); sections = Medicines (open) · Conditions & allergies · Tests & follow-ups (collapsed). **Emergency and doctor view stay fully expanded.** | Naveen | Open |
| C16 | Emergency + doctor view: second medicines section is titled **"Other current medicines"** and excludes what's already under "Blood thinners and insulin on record" (no duplicate Clopidogrel). | Naveen (doctor view), Dinesh (visit) | Open |
| C17 | Text fixes: generic-name placeholder → "Type the generic name" (no suggested composition); records header → "5 records · 5 providers". | Dinesh | Open |
| C18 | **Caregiver note (optional) on Add record**, e.g. "Neurology follow-up, Dr. Ranganathan". Sent to /api/extract as a **hint for provider/type/date only – the document always wins**. Saved in `records.caregiver_note`, shown on the record as "Added by Lakshmi". **Never a cited fact, not used by SUMMARY RULES or the chatbot.** SQL: `alter table public.records add column caregiver_note text;` | Dinesh (field), Imaan (SQL + save), Sanjay (extract prompt) | Open |
| C19 | QA before 15:30: source chip tap shows full provider + date + source_text; Tamil switch on every screen; **beat 4** (confirm record #6 → allergy at top of Emergency, "no allergy" gap gone); QR opens on a phone once sprint is merged to main. | Sarvesh | Open |

**Not today (pitch as next steps):** public marketing site → sign-in → this app; per-user accounts.

### 13:55 · Data functions, C18 backend, status (Sanjay)
| ID | Change | Owner | Status |
|---|---|---|---|
| C20 | **`lib/api-client.ts`** (from the 13:25 task list): `getRecords`, `extractRecord(file, note?)` (resizes to 1600 px JPEG), `saveRecord(draft, status)` (photo to the private bucket, note saved), `getSummary`, `createShare`, `askChat`, `getShare`. How to use them: **`docs/API.md`**. Tested against the live database. | Sanjay | Done |
| C21 | **C18 backend done:** `/api/extract` passes the note to `extractPrompt` (live test: a misleading note was ignored, the document won); `caregiver_note` column added in Supabase and in `supabase/schema.sql`; `saveRecord` stores it. Left for C18: the note box on Add record and "Added by Lakshmi" on the record (Naveen, per the 13:25 task list). | Sanjay | Done |
| C22 | **`/visit` and `/share` built and live:** visit-type selector, `/visit?type=emergency`, Emergency order, C16 "Other current medicines" on the caregiver side, "Not yet checked" note, footer; Share = C1 consent first (C2 wording, EN + TA), then QR + link + expiry in IST + Copy link + "Open as the doctor". From 13:25 these files are Naveen's. | Sanjay | Done |
| C23 | **Imaan added 15 older confirmed records** (2023 – Apr 2026, 10 more providers). Summary unchanged (same 3 gaps, same current medicines); chat lists only current medicines. Put their SQL in `supabase/seed.sql` so a seed rerun keeps them. QA step 1 / C17 header becomes **"20 records · 15 providers"**. | Imaan (SQL in repo), Sarvesh (QA numbers) | Open |
| C24 | Remove Sanjay's test record before the demo: `delete from public.records where id = '4615f5fc-b69f-4863-bed6-a30801de8fb7';` | Imaan | Open |
| C25 | **C23 dropped (Sarvesh's call):** demo stays at the planned **5 records · 5 providers**; the 15 older records were removed by a seed rerun, `seed.sql` unchanged. C24's test record is gone too. Checked live: 5 confirmed records, 0 not yet checked. | Sarvesh, Imaan | Done |

### 15:15 · Visit page wording, family events (Sarvesh)
| ID | Change | Owner | Status |
|---|---|---|---|
| C26 | **"Reported by family" events.** Records screen: "+ Add an event" (date + text, e.g. "Fell in the bathroom this morning"). Shown on the visit page and in the doctor share as **"Reported by family / The family's own words, not from a document"**, apart from the cited facts. **Never a cited fact; not used by SUMMARY RULES, gap checks or the chatbot** (attached after `buildSummary`). SQL: run `supabase/events.sql` (new `events` table, RLS on, demo read/insert). Until it runs, the section simply doesn't show. | Imaan (run SQL), Sarvesh (built) | Open |
| C27 | **Visit page explains itself:** tab and title "For the doctor"; one-line intro; 3 steps (Pick the visit · Check the page · Share by QR); "Which visit is this?" with one line per visit type (EN + TA). | Sarvesh | Done |
| C28 | **Live data check before the demo:** the live Emergency summary still shows records outside the planned 5 (Sai Karuna, Mallika Nursing Home: Cabergoline, Cholecalciferol, Levothyroxine, Infective Hepatitis, Cholecystitis) and record #6 already confirmed (Penicillin shows before beat 4). Reset to the 5 planned records + #6 not yet added. | Imaan | Open |
| C29 | **Voice input rebuilt (mic didn't record, or stopped halfway).** The mic now records until you tap stop (timer shown, 60 s max) and turns the speech into text on our server (`/api/transcribe`: Groq Whisper `whisper-large-v3`, Gemini backup; audio not stored). The words land in the box for the caregiver to check before sending. Works in Chrome, Edge, Safari and Firefox. Added to **"Add an event"** as well as chat and the record note. | Sanjay | Done |
| C30 | **"About this medicine" backend (✨ button per medicine; Naveen builds the UI).** `getMedicineInfo(generic, lang)` -> `POST /api/medicine`. **All code, no AI:** (1) a plain-language general description from a fixed list simplified from MedlinePlus, labelled general and not about Ramesh; (2) the instructions decoded ("0-0-1" -> "1 at night", BD, HS, SOS, before food); (3) his record history: who prescribed it, when, dose changes, bills, plus the rule-2 dose mismatch. Always shows the no-advice line. EN + TA. See docs/API.md. | Sanjay (backend), Naveen (UI) | Open |
| C31 | **Product name Ninaivu (Tamil for "remember"); real Coimbatore provider names for records 1–5** (text only; sample images and record 6 unchanged): Kovai Government Hospital → **Sri Ramakrishna Hospital** (stamp "Ramakrishna"), Annai Diagnostics → **PSG Hospitals**, Sri Ranga Neuro Clinic → **KMCH Hospital**, Kovai Diabetes Care → **GKNM Hospital**, Sri Murugan Medicals → **Apollo Pharmacy**. Updated in `seed.sql`, `docs/samples/seed-demo.sql`, `lib/mock.ts` and the live database (rename only). | Sanjay | Done |
| — | **Next step (pitch, not today):** tablets running out: from the bill date, quantity and frequency, show "30 tablets, 1 a day → lasts until about 19 Dec" (facts only, no "you skipped" guesses). Needs quantity in the extraction. | – | – |
