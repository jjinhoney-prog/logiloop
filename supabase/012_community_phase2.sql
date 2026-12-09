-- Manual migration only. Re-runnable; no seeds.
alter table public.community_posts add column if not exists tags text[] not null default '{}';
alter table public.community_posts add column if not exists wanted_responder text not null default '';
create table if not exists public.partner_posts (
 id uuid primary key, inquiry_id bigint not null references public.inquiries(id),
 listing_id text not null references public.listings(id),
 kind text not null check (kind in ('여유 캐파','신규 센터','장비/인력','기타')),
 region text not null, temperature text not null, available_from text not null,
 content text not null check (char_length(content) between 1 and 300),
 state text not null default 'pending' check (state in ('pending','published','rejected')),
 revision uuid not null, created_at timestamptz not null default now(), published_at timestamptz, expires_at timestamptz
);
create table if not exists public.community_rooms (
 region text primary key check (region in ('강서/신항','김해','양산','창원/진해','부산 도심','그 밖의 지역')),
 url text not null check (url like 'https://open.kakao.com/%'), updated_at timestamptz not null default now()
);
create index if not exists partner_posts_public_idx on public.partner_posts(state,expires_at,listing_id);
alter table public.community_posts enable row level security;
alter table public.partner_posts enable row level security;
alter table public.community_rooms enable row level security;
revoke all on public.community_posts, public.partner_posts, public.community_rooms from anon, authenticated;
grant all on public.community_posts, public.partner_posts, public.community_rooms to service_role;
