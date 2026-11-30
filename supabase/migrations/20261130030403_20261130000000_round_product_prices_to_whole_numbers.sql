/*
# Round product prices to whole numbers

1. Purpose
- 6 products (created in the Nov 22 import batch) stored decimal prices
  like 59.99, 69.98, 64.98. The merchant wants whole-number prices.

2. Changes
- `products.price`: rounds any price with a fractional part up to the
  next whole number (59.99 -> 60, 69.98 -> 70). Whole-number prices
  are left untouched.
- Uses ceiling (round up), never rounds down, so no price decreases.
- No schema changes; this is a one-time data correction.

3. Security
- No RLS or grant changes. Data update only.
*/

UPDATE products
SET price = CEIL(price)
WHERE price IS NOT NULL
  AND price <> CEIL(price);
