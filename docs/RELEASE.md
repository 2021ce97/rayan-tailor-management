# Rayan Tailor release and maintenance

## What to run

For the existing shop, run only **supabase/family_order_upgrade.sql**, in full, once before the frontend release. This assumes the existing Rayan tables, staff policies and Supabase Auth are already in place. The file groups order and retail changes, payments, returns and cash closing into one transaction. It also inserts missing standard garment settings. Do not run individual patches, demo seeds or fresh setup on the existing shop.

For a completely empty Supabase project only, use **supabase/rayan_complete_setup.sql** instead. It includes legacy cleanup. Never use it to repair a live shop. No production changes were made during release testing.

## Publish checklist

1. Schedule a quiet window. Keep the prior frontend deployment. Record counts and balances for customers, orders, stock, sales and closing days. Take a restorable database backup including schema and policies and separately preserve uploaded files. The app's encrypted export alone does not include Auth, external files or database functions.
2. Rehearse on a private staging copy matching production. Verify the project name and branch before running SQL. Pause shop entry and run the entire upgrade in Supabase SQL Editor. On any error stop, roll back an open transaction and investigate. A five-second lock timeout can be retried after activity stops. Check the original records and staff access before continuing.
3. Use the source ZIP extracted at the project root for Vercel. Use Node 24, npm ci, npm run lint, npm test and npm run build. Output is dist. Configure VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY for the intended environment. Never supply a service-role key. Keep preview builds on a separate test database. Use the included vercel.json for routing.
4. The static ZIP is the compiled site with the build-time project connection. Only serve it for that intended project. Use HTTPS and route app paths to index.html. Do not publish the source ZIP, SQL, local workspace dist folder, documentation, reports or backups as public static files.
5. On staging, verify a family order, two prices, advance, later collection, refund, product sale and return. Reconcile balances, dates and stock. Print one A5 customer bill and A6 tailor sheet on the shop printer. Check a small phone in English, Dari and Pashto. Promote only after sign-off.
6. After release check login, existing bills, stock, statements and receipt previews read-only. If checks fail, pause transactions and switch back to the prior frontend. Preserve new transactions and involve the database administrator before any database restore. Never replay a seed or overwrite recent sales.

## Maintenance

- Daily — reconcile closing totals, check low stock, review failures and verify a dated encrypted backup. In Design & Settings open Backup, enable the schedule and store the password separately. It runs in a signed-in browser, keeps seven local copies and catches up on reopening. Download copies to protected storage before clearing browser data.
- Weekly — use Recover & verify with a downloaded file on a trusted device. Check the table counts. This tests a temporary database and does not replace the shop. Protect any unencrypted SQL.
- Monthly and before upgrades — rehearse recovery on an isolated database, check storage files and access, review dependencies and run the tests. Keep the last working build and migration record.

## Release evidence and limits

The local build and type check passed. The 23 automated tests include payment retries and stale updates, period calculations, refunds, closing, stock thresholds, drafts, backup recovery and a PostgreSQL migration rehearsal. The release test simulates Supabase Auth, removes selected newer fields, runs the upgrade twice, checks the saved 3,725 AFN closing and tests a retried sale followed by a competing last-item sale. This is sequential database verification, not a simultaneous live load test.

Isolated Chrome checks used demo data. English, Dari and Pashto receipt previews were exercised at widths 320, 360, 390, 768 and 844 pixels. Customer and tailor PDFs were generated. Account statements, stock alerts, backup layout and cash closing were checked in three languages. English New Order and Settings were checked at 320, 390 and 1280 pixels. Real phone browsers, physical printers, every translation, actual production schema drift and hosting remain release-day checks.
