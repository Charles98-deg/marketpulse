-- Keep the ingestion credential verifier in a non-exposed schema.
-- Only the Supabase service role used by the Edge Function can read this hash.
create schema if not exists marketpulse_private;
revoke all on schema marketpulse_private from public, anon, authenticated;
grant usage on schema marketpulse_private to service_role;

create table if not exists marketpulse_private.ingestion_secrets (
  name text primary key check (name = 'marketpulse_ingestion'),
  value_hash text not null check (value_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table marketpulse_private.ingestion_secrets enable row level security;
revoke all on table marketpulse_private.ingestion_secrets from public, anon, authenticated;
grant select on table marketpulse_private.ingestion_secrets to service_role;

insert into marketpulse_private.ingestion_secrets (name, value_hash)
values ('marketpulse_ingestion', '9dfbb6078abb21081f4b5429ff6cfede6cd0053d66d115a11896d084c0fe83ed')
on conflict (name) do update
set value_hash = excluded.value_hash,
    updated_at = now();
