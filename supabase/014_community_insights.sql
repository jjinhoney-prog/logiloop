-- Manual application only, after 011–013. Safe to rerun.
begin;
alter table public.community_posts drop constraint if exists community_posts_kind_check;
alter table public.community_posts add constraint community_posts_kind_check check (kind in ('question','insight'));
alter table public.community_posts
 add column if not exists summary text default '',
 add column if not exists sources jsonb not null default '[]'::jsonb,
 add column if not exists insight_type text default '',
 add column if not exists related_listing_id text null references public.listings(id);
alter table public.community_posts drop constraint if exists community_posts_insight_check;
alter table public.community_posts add constraint community_posts_insight_check check (
 kind <> 'insight' or (author='operator' and char_length(content) between 300 and 3000
 and summary is not null and char_length(summary)<=120
 and insight_type is not null and insight_type in ('시장 인사이트','네트워크 소식','실무 팁')
 and case when jsonb_typeof(sources)='array' then jsonb_array_length(sources)>=1 else false end)
);
commit;
