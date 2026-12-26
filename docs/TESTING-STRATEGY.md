# Testing strategy

## Before live launch

- Type-check and lint on every change.
- Run deterministic adapter/parser unit tests in CI.
- Run a production build in CI.
- Test responsive layouts at mobile, tablet and desktop widths.
- Test empty, stale, delayed, disconnected and error states.
- Validate source timestamps and timezone conversions.
- Test ingestion idempotency and duplicate linking.
- Verify that AI failure does not interrupt raw event ingestion.
- Confirm that secrets are never included in client bundles or logs.
- Check external links and source attribution.

## Current automated coverage

- BLS series adapter: success response, configured series, monthly-period selection, optional registered API v2 selection, missing series, unsuccessful API status and HTTP failures.
- BLS iCalendar parser: future-event filtering, ordering, Eastern-to-UTC conversion, folded lines and invalid dates.
- Federal Reserve RSS parser: CDATA/entity decoding, publication and receipt timestamps, source-host validation and malformed-feed rejection.
- External responses are parsed through runtime guards; fixtures are deterministic and do not require network access.

## Data quality tests

Use timestamped fixtures with known publisher metadata. Test missing publication times, timezone ambiguity, revised releases, conflicting reports, syndicated duplicates, malformed payloads and delayed source responses.

## Analysis evaluation

Maintain a human-reviewed evaluation set. Score factual attribution, correct extraction, instrument relevance, uncertainty calibration and unsupported causal claims. Historical evaluations must prevent future information from leaking into the model input.

## Release gate

Do not label the service live until source latency, source failure monitoring, provenance completeness and operational recovery have been measured and reviewed.
