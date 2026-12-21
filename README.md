# Simple Tailor Shop

A tailored shop-management system for orders, customer measurements, fabric and product inventory, sales history, receipts, backups, and Dari/Pashto/English use.

## Source structure

- `src/pages` — full application screens
- `src/components` — reusable interface components
- `src/services` — shop data operations, printing, and legacy-data migration
- `src/lib` — Supabase client and shared helpers
- `src/translations` — English, Dari, and Pashto copy
- `supabase/migrations` — database schema and security changes.........

## Local setup

1. Install Node.js 20+ and run `npm install`.
2. Run `supabase/migrations/20260922_direct_client.sql` in the Supabase SQL Editor.
3. Create the staff user in Supabase Authentication > Users.
4. Copy `.env.example` to `.env` and set the Supabase URL and publishable key. Do not commit `.env`.
5. Run `npm run dev`, then open the URL Vite displays.

The React app connects directly to Supabase. On the first successful login, legacy browser data is uploaded to Supabase and removed from browser storage after the upload succeeds.

## Duplicate bill numbers

Run `supabase/migrations/20261118_allow_duplicate_order_numbers.sql` in the Supabase SQL Editor before deploying the duplicate-bill-number update. Apply it after the earlier migrations, including `20261021_manual_order_numbers.sql`.

The migration removes bill-number uniqueness while preserving each order's internal ID and existing data. It also lets public tracking return every matching bill, beyond the previous 20-result limit. Both dashboard search fields show all matching orders, subject to the selected status and payment filters.

## Production

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in the deployment provider, then run `npm run build`....,,,,..m.....

## Operations

Apply the order-cost migration before deploying this client. Enter both costs per order, including explicit zeros, or leave both blank for the historical 30% estimate. Avoid counting the same direct cost again as an operating expense. Run `npm test` with Node 22.13 or later. See [database recovery and load measurements](docs/database-recovery.md).
