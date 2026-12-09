-- Apply manually after existing migrations. No public client access.
create table if not exists public.community_posts (
 id uuid primary key, kind text not null default 'question' constraint community_posts_kind_check check (kind in ('question')),
 state text not null default 'pending' check (state in ('pending','published','rejected','archived')),
 author text not null check (author in ('shipper','operator')),
 title text not null check (char_length(title) between 1 and 120),
 content text not null check (char_length(content) between 1 and 5000),
 industry text not null, region text not null, volume text not null, temperature text not null,
 access_hash text unique,
 notification_email text not null default '', revision uuid not null,
 created_at timestamptz not null default now(), published_at timestamptz, expires_at timestamptz
);
create table if not exists public.community_answers (
 id uuid primary key, post_id uuid not null references public.community_posts(id) on delete restrict,
 inquiry_id bigint not null references public.inquiries(id) on delete restrict,
 listing_id text not null references public.listings(id) on delete restrict,
 content text not null check (char_length(content) between 1 and 5000),
 state text not null default 'pending' check (state in ('pending','published','rejected')),
 revision uuid not null, created_at timestamptz not null default now(), published_at timestamptz
);
create index if not exists community_posts_state_idx on public.community_posts(state,created_at desc);
create index if not exists community_answers_post_idx on public.community_answers(post_id,state);
create index if not exists community_answers_listing_idx on public.community_answers(listing_id,state);
alter table public.community_posts enable row level security;
alter table public.community_answers enable row level security;
revoke all on public.community_posts, public.community_answers from anon, authenticated;
grant all on public.community_posts, public.community_answers to service_role;
