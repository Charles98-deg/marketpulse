insert into public.sources (id, publisher, source_type, source_url, description)
values (
  'treasury-daily-yield-curve',
  'U.S. Department of the Treasury',
  'market_data',
  'https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView',
  'Daily Treasury par yield curve based on indicative closing market bid quotations. Daily macro context only; not intraday or tradeable quotes.'
)
on conflict (id) do update set
  publisher = excluded.publisher,
  source_type = excluded.source_type,
  source_url = excluded.source_url,
  description = excluded.description;
