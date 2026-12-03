/*
# Add details column to activity_logs

1. Modified Tables
- `activity_logs`
  - New column `details` (text, nullable): a human-readable description of what
    changed, e.g. "Stock: 12 → 40 (codes: EXT-01)" or "Price: 250 → 300".
    Nullable so existing rows and simple events (e.g. LOGIN) stay valid.

2. Security
- No policy changes. Existing policies already allow full column access for
  authenticated users; anon cannot read this table.
- Explicitly grant INSERT on the new column to `authenticated` so log writes
  that include details succeed under column-level grants.
*/

ALTER TABLE activity_logs ADD COLUMN IF NOT EXISTS details text;

GRANT INSERT (details) ON activity_logs TO authenticated;
