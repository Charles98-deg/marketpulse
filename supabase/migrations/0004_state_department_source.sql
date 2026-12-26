insert into public.sources (id, publisher, source_type, source_url, description)
values (
  'state-department-press-rss',
  'U.S. Department of State',
  'rss',
  'https://www.state.gov/rss-feed/press-releases/feed/',
  'Official State Department press releases and foreign-policy statements. Publication confirmation does not independently verify every underlying claim.'
)
on conflict (id) do update set
  publisher = excluded.publisher,
  source_type = excluded.source_type,
  source_url = excluded.source_url,
  description = excluded.description;
