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
2. In Supabase Authentication settings enable **Write audit logs to the database**. For a fresh project run `supabase/rayan_complete_setup.sql`. For an existing installation apply pending migrations through `20261222_auto_provision_staff.sql` once.
3. In **Authentication → Users → Add user → Create new user**, enter the staff email and password. Auto-confirm the email or have the user confirm it before signing in. The database grants staff access when Supabase records its privileged email-user creation event. Existing accounts with a matching retained event are enrolled once. Public signups, missing audit evidence and explicit staff denials are excluded. Sign out and back in to refresh an existing session. See [Supabase Auth audit logs](https://supabase.com/docs/guides/auth/audit-logs).

4. Configure `VITE_SUPABASE_URL` and the public `VITE_SUPABASE_PUBLISHABLE_KEY` from the project's Connect panel. Keep service-role and secret keys out of Vite, the repository and deployment build inputs.
5. Run `npm run dev` locally or `npm run build` for production. Sign in with the staff email and password. Shop records and settings are stored in Supabase; the browser retains the authentication session and language preference.

## Operations;;;;

Apply the order-cost migration before deploying this client. Enter both costs per order, including explicit zeros, or leave both blank for the historical 30% estimate. Avoid counting the same direct cost again as an operating expense. Run `npm test` with Node 22.13 or later. See [database recovery and load measurements](docs/database-recovery.md).

### Demo records

For a disposable demo Supabase project, run [supabase/demo_seed.sql](supabase/demo_seed.sql) in the SQL Editor after setup and the migrations. Reload the app as a staff user. The seed adds tailoring orders at four stages, customers, fabric stock with two linked tailoring orders, watches and perfume with sales, and expenses. Rerunning it preserves existing seed rows. Dates are relative to the first run.
