-- ILMUplay shared pairing storage (Supabase Postgres).
--
-- Run this in the Supabase SQL editor for the project that BOTH the deployed
-- Studio (Vercel) and the local dev Studio will use. Then set:
--   SUPABASE_URL            (https://<project>.supabase.co)
--   SUPABASE_SERVICE_KEY    (service_role key — server-side only, never in
--                             the frontend / NEXT_PUBLIC_*)
-- on the Studio deployment. With these set, /api/go-session validates codes
-- against this shared store, so any serverless instance sees the same
-- pairing state.

create table if not exists pairing_sessions (
  code                 text primary key,      -- the 6-digit code (leading zeros preserved)
  studio_token         text not null unique,
  phone_token          text unique,
  phone_prior          text,
  phone_prior_expires  bigint not null default 0,
  device_id            text,
  device_name          text not null default '',
  code_expires         bigint not null,       -- epoch ms
  expires              bigint not null,       -- epoch ms
  phone_last_seen      bigint,
  bug                  jsonb,
  draft                jsonb,
  result               jsonb,
  learning_events      jsonb not null default '[]'::jsonb,
  created_at           timestamptz not null default now()
);

create index if not exists pairing_sessions_phone_token_idx on pairing_sessions (phone_token);
create index if not exists pairing_sessions_device_idx on pairing_sessions (device_id);
create index if not exists pairing_sessions_expires_idx on pairing_sessions (expires);

create table if not exists paired_devices (
  device_id   text primary key,
  token       text not null unique,
  name        text not null default '',
  created_at  bigint not null,
  last_seen_at bigint not null,
  revoked_at  bigint
);

create index if not exists paired_devices_token_idx on paired_devices (token);
create index if not exists paired_devices_revoked_idx on paired_devices (revoked_at);

-- Housekeeping: expired sessions are deleted by the app's sweep on every
-- request; this periodic job is a belt-and-braces cleanup for idle periods.
-- Enable it in Supabase → Database → Scheduled jobs (pg_cron) if desired:
--
-- select cron.schedule('ilmu-pairing-cleanup', '*/10 * * * *', $$
--   delete from pairing_sessions
--    where expires < (extract(epoch from now()) * 1000)::bigint
--       or (phone_token is null
--           and code_expires < (extract(epoch from now()) * 1000)::bigint - 60000);
-- $$);
