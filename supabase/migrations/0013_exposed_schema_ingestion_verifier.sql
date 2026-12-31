-- PostgREST only exposes configured schemas. Keep the verifier in public
-- but revoke all client-role grants and enforce RLS; only service_role can read it.
create table if not exists public.marketpulse_ingestion_secrets (
  name text primary key check (name = 'marketpulse_ingestion'),
  value_hash text not null check (value_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.marketpulse_ingestion_secrets enable row level security;
revoke all on table public.marketpulse_ingestion_secrets from public, anon, authenticated;
grant select on table public.marketpulse_ingestion_secrets to service_role;

insert into public.marketpulse_ingestion_secrets (name, value_hash)
values ('marketpulse_ingestion', '9dfbb6078abb21081f4b5429ff6cfede6cd0053d66d115a11896d084c0fe83ed')
on conflict (name) do update
set value_hash = excluded.value_hash,
    updated_at = now();
