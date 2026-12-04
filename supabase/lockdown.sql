-- LOCKDOWN. Apply only AFTER the new code is live on production AND
-- SUPABASE_SECRET_KEY is set in Vercel. After this, the public key in the
-- browser can no longer read or write the shared caches, credit counters or the
-- old shared record; only the server (secret key) and signed-in users (their own
-- user_data row) can.
drop policy if exists "chajiw anon insert" on public.chajiw_cloud_data;
drop policy if exists "chajiw anon read" on public.chajiw_cloud_data;
drop policy if exists "chajiw anon update" on public.chajiw_cloud_data;
revoke all on public.chajiw_cloud_data from anon, authenticated;

drop policy if exists "Anyone can add shared sentence analyses" on public.juzi_sentence_cache;
drop policy if exists "Sentence analyses are readable by everyone" on public.juzi_sentence_cache;
drop policy if exists "Public can add Juzi word cache" on public.juzi_word_cache;
drop policy if exists "Public can read Juzi word cache" on public.juzi_word_cache;
drop policy if exists "Public can add Juzi word insights cache" on public.juzi_word_insights_cache;
drop policy if exists "Public can read Juzi word insights cache" on public.juzi_word_insights_cache;
drop policy if exists "juzi_reports_insert" on public.juzi_reports;
revoke all on public.juzi_sentence_cache, public.juzi_word_cache, public.juzi_word_insights_cache, public.juzi_reports from anon, authenticated;

revoke execute on function public.ai_reserve(text, text, numeric, numeric, numeric) from anon, authenticated;
revoke execute on function public.ai_settle(uuid, boolean, text, int, int, int, boolean) from anon, authenticated;
revoke execute on function public.ai_cache_hit() from anon, authenticated;
grant execute on function public.ai_reserve(text, text, numeric, numeric, numeric) to service_role;
grant execute on function public.ai_settle(uuid, boolean, text, int, int, int, boolean) to service_role;
grant execute on function public.ai_cache_hit() to service_role;
