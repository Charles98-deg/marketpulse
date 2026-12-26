insert into public.sources (id, publisher, source_type, source_url, description)
values (
  'ofac-recent-actions',
  'U.S. Department of the Treasury — Office of Foreign Assets Control',
  'news',
  'https://ofac.treasury.gov/recent-actions',
  'Official OFAC Recent Actions index. The feed adapter retains headlines and dates only; full notice text must be retrieved before AI analysis.'
)
on conflict (id) do update set
  publisher = excluded.publisher,
  source_type = excluded.source_type,
  source_url = excluded.source_url,
  description = excluded.description;
