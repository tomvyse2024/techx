# TECH X catalog seed

The catalog uses the existing `public.products` table and the existing admin editor. No schema migration is needed. The seed currently contains 41 catalog references, including 13 3D printing entries and accessories.

1. In Supabase Dashboard, select the existing TECH X project and open **SQL Editor**.
2. Review and run `catalog-seed.sql` once.
3. The insert uses `ON CONFLICT (item_code) DO NOTHING`; existing rows are not updated or deleted.
4. Every seeded row starts with price `0` and stock `0`. The website shows **Contact for Price** and **Pre-order / Contact to Confirm**, and does not allow these rows to enter cart or checkout.
5. In `admin.html`, set confirmed local price, stock, exact variant/specifications, and replace the category illustration with an authorized product photo when available.

The included `catalog-sources.json` records product references and source pages. It also records each local placeholder asset. Official product images are not copied because explicit reuse permission was not confirmed. The SVG assets are locally authored category illustrations and are labeled as placeholders in the artwork itself.
