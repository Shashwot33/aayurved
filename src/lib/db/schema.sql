create table reviews (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('video','text')),
  title text,
  customer_name text,
  caption text,
  body text,
  rating smallint check (rating between 1 and 5),
  video_url text,
  video_storage_key text,
  external_video_url text,
  poster_url text,
  poster_storage_key text,
  duration_seconds integer,
  portrait boolean not null default false,
  sort_order integer not null default 0,
  is_published boolean not null default false,
  consent_confirmed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (not is_published or consent_confirmed)
);
create index reviews_public_idx on reviews (is_published, sort_order, created_at desc);
