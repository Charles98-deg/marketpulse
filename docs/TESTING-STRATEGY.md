# Testing strategy

## Before live launch

- Type-check and lint on every change.
- Run a production build in CI.
- Test responsive layouts at mobile, tablet and desktop widths.
- Test empty, stale, delayed, disconnected and error states.
- Validate source timestamps and timezone conversions.
- Test ingestion idempotency and duplicate linking.
- Verify that AI failure does not interrupt raw event ingestion.
- Confirm that secrets are never included in client bundles or logs.
- Check external links and source attribution.

## Data quality tests

Use timestamped fixtures with known publisher metadata. Test missing publication times, timezone ambiguity, revised releases, conflicting reports, syndicated duplicates, malformed payloads and delayed source responses.

## Analysis evaluation

Maintain a human-reviewed evaluation set. Score factual attribution, correct extraction, instrument relevance, uncertainty calibration and unsupported causal claims. Historical evaluations must prevent future information from leaking into the model input.

## Release gate

Do not label the service live until source latency, source failure monitoring, provenance completeness and operational recovery have been measured and reviewed.
