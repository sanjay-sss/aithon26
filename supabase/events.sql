-- Family events log (change log C26): things the caregiver reports, e.g. "Fell in the bathroom this morning".
-- Shown as "Reported by family" on the visit page and the doctor share. NEVER a cited fact:
-- not used by the SUMMARY RULES, the gap checks or the chatbot.
-- Safe to rerun. Paste into the Supabase SQL Editor.

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  event_date date not null,
  text text not null check (char_length(btrim(text)) between 1 and 500),
  created_at timestamptz not null default now()
);

alter table public.events enable row level security;

-- Demo only (no per-user accounts, synthetic data): same open access as public.records.
drop policy if exists "demo read events" on public.events;
drop policy if exists "demo add events" on public.events;
create policy "demo read events" on public.events for select to anon, authenticated using (true);
create policy "demo add events"  on public.events for insert to anon, authenticated with check (true);
