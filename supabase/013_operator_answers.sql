-- Manual application only. Transactional and safe to rerun after 011.
begin;
alter table public.community_answers add column if not exists author text not null default 'partner';
alter table public.community_answers alter column inquiry_id drop not null, alter column listing_id drop not null;
alter table public.community_answers drop constraint if exists community_answers_author_check;
alter table public.community_answers add constraint community_answers_author_check check (author in ('partner','operator'));
alter table public.community_answers drop constraint if exists community_answers_author_links_check;
alter table public.community_answers add constraint community_answers_author_links_check check ((author='partner' and inquiry_id is not null and listing_id is not null) or (author='operator' and listing_id is null));
commit;
