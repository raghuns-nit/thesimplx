/*
# Add product unit fields and editable field-name/value settings

1. Plain-English summary
   - Adds three optional fields to products so items packed in boxes can be tracked:
     * `size_unit` — the unit the "Size" text is measured in (mm, cm, inch, ft).
     * `alt_unit` — an alternate stocking unit, for now only "Box" (or null = none).
     * `alt_qty` — how many base pieces are in one alternate unit (e.g. 2 tiles per box).
   - Adds two settings columns so the admin can rename every field label and edit
     dropdown option lists across the admin and public screens, grouped per screen:
     * `field_labels` (jsonb) — mapping of screen/key -> custom label text.
     * `field_options` (jsonb) — mapping of option-list key -> array of values.

2. Modified tables
   - `products`: + `size_unit text`, + `alt_unit text`, + `alt_qty numeric(12,2)`.
     All nullable; existing rows are untouched (null = not set).
   - `settings`: + `field_labels jsonb default '{}'`, + `field_options jsonb default '{}'`.

3. Security
   - No RLS changes. `products` and `settings` already have grants/policies;
     new columns inherit table-level privileges automatically.

4. Notes
   - Nothing existing changes: blank values keep current behaviour (no size unit,
     no alternate unit, default labels and option lists built into the app).
   - No transaction control statements used.
*/

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS size_unit text,
  ADD COLUMN IF NOT EXISTS alt_unit text,
  ADD COLUMN IF NOT EXISTS alt_qty numeric(12,2);

ALTER TABLE settings
  ADD COLUMN IF NOT EXISTS field_labels jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS field_options jsonb NOT NULL DEFAULT '{}'::jsonb;
