-- Transparent secondary-source fallbacks for public macroeconomic observations.
-- FRED distributes the following series with BLS/BEA as the originating agencies.
-- MarketPulse must label FRED as the immediate publisher when this fallback is used.

insert into public.sources (id, publisher, source_type, source_url, description)
values
  (
    'fred-bls-economic-series',
    'Federal Reserve Bank of St. Louis — FRED (series sourced from BLS)',
    'economic_api',
    'https://fred.stlouisfed.org/graph/fredgraph.csv?id=CPIAUCSL,UNRATE,PAYEMS',
    'Secondary distribution of BLS-origin CPI, unemployment and nonfarm payroll series. Use only when direct BLS access is unavailable; attribute FRED as the immediate data publisher.'
  ),
  (
    'fred-bea-pce-series',
    'Federal Reserve Bank of St. Louis — FRED (series sourced from BEA)',
    'economic_api',
    'https://fred.stlouisfed.org/graph/fredgraph.csv?id=PCEPI,PCEPILFE',
    'Secondary distribution of BEA-origin headline and core PCE price-index series. Use only when direct BEA API access is unavailable; attribute FRED as the immediate data publisher.'
  )
on conflict (id) do update set
  publisher = excluded.publisher,
  source_type = excluded.source_type,
  source_url = excluded.source_url,
  description = excluded.description;
