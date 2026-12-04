-- Juzi: reports of wrong data sent from the "แจ้งข้อมูลผิด" button.
-- Run once in Supabase → SQL Editor.

create table if not exists public.juzi_reports (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  sentence text not null,
  word text,
  issue text not null,          -- pinyin | meaning | segmentation | example | translation | other
  note text,
  shown jsonb,                  -- what the app showed when the report was sent
  status text not null default 'open'  -- open | fixed | ignored
);

alter table public.juzi_reports enable row level security;

-- The app may only add reports. Nobody can read them with the public key;
-- you read and edit them in the Supabase dashboard.
drop policy if exists "juzi_reports_insert" on public.juzi_reports;
create policy "juzi_reports_insert" on public.juzi_reports
  for insert to anon, authenticated
  with check (
    char_length(sentence) between 1 and 2000
    and char_length(coalesce(note, '')) <= 500
    and issue in ('pinyin','meaning','segmentation','example','translation','other')
  );

-- How to fix a reported sentence for every user:
-- 1. Table Editor → juzi_reports: read the report (sentence, word, issue, note).
-- 2. Table Editor → juzi_sentence_cache: find the row whose normalized_text is
--    that sentence (analysis_version = 'seg-v2') and correct the "analysis" JSON,
--    or delete the row so the app analyses the sentence again.
-- 3. Set the report's status to 'fixed'.
