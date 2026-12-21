# Rayan Tailor Management

## Source structure

- `src/pages` — full application screens
- `src/components` — reusable interface components
- `src/services` — Supabase shop operations and printing
- `src/lib` — Supabase client and shared helpers
- `src/translations` — English, Dari, and Pashto copy
- `supabase/migrations` — database schema and security changes

## Local setup

1. Use Node.js 22.13+ and run `npm ci`.
2. In a **new Supabase project**, run `supabase/rayan_complete_setup.sql`. For an existing installation, apply only pending migrations, including `20261221_staff_access.sql`.
3. Invite or create the staff account through Supabase Authentication. In the trusted SQL Editor, replace the placeholder UUID below with its verified Auth user ID. Reauthenticate after granting access. Users cannot grant this flag through editable profile metadata.

~~~sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"shop_staff":true}'::jsonb
where id = '<STAFF-AUTH-USER-UUID>'::uuid;
~~~

4. Configure `VITE_SUPABASE_URL` and the public `VITE_SUPABASE_PUBLISHABLE_KEY` from the project's Connect panel. Keep service-role and secret keys out of Vite, the repository and deployment build inputs.
5. Run `npm run dev` locally or `npm run build` for production. Sign in with the staff email and password. Shop records and settings are stored in Supabase; the browser retains the authentication session and language preference.

## Operations;;;;

Apply the order-cost migration before deploying this client. Enter both costs per order, including explicit zeros, or leave both blank for the historical 30% estimate. Avoid counting the same direct cost again as an operating expense. Run `npm test` with Node 22.13 or later. See [database recovery and load measurements](docs/database-recovery.md).
