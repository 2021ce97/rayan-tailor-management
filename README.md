# Rayan Tailor Management

## Source structure

- `src/pages` — full application screens
- `src/components` — accounts, backup, navigation, orders, receipts and shared controls, with styles next to their components
- `src/services` — Supabase shop operations and printing
- `src/lib` — Supabase client and shared helpers
- `src/translations` — English, Dari, and Pashto copy
- `public` — images used by the app
- `supabase` — existing-shop upgrade and fresh-install SQL
- `supabase/migrations` — historical migration sequence
- `supabase/patches` — individual legacy upgrades, already included in the combined upgrade
- `supabase/tools` — demo seed and measurement recovery audit, for deliberate use only
- `tests` — isolated regression tests
- `docs` — [shop guide](docs/SHOP-GUIDE.md), [release and maintenance](docs/RELEASE.md) and [database recovery](docs/database-recovery.md)

## Local setup

1. Use Node.js 22.13+ and run `npm ci`.
2. In Supabase Authentication settings enable **Write audit logs to the database**. For an empty project use `supabase/rayan_complete_setup.sql`. For an existing Rayan shop needing the combined upgrade, follow [the release checklist](docs/RELEASE.md) and use only `supabase/family_order_upgrade.sql`. Folder cleanup requires no database changes.
3. In **Authentication → Users → Add user → Create new user**, enter the staff email and password. Auto-confirm the email or have the user confirm it before signing in. The database grants staff access when Supabase records its privileged email-user creation event. Existing accounts with a matching retained event are enrolled once. Public signups, missing audit evidence and explicit staff denials are excluded. Sign out and back in to refresh an existing session. See [Supabase Auth audit logs](https://supabase.com/docs/guides/auth/audit-logs).

4. Configure `VITE_SUPABASE_URL` and the public `VITE_SUPABASE_PUBLISHABLE_KEY` from the project's Connect panel. Keep service-role and secret keys out of Vite, the repository and deployment build inputs.
5. Run `npm run dev` locally or `npm run build` for production. Sign in with the staff email and password. Shop records and settings are stored in Supabase; the browser retains the authentication session and language preference.

## Checks and generated files

Run `npm run lint`, `npm test` and `npm run build` before publishing. Only deploy the generated `dist/` directory on a static host. Builds can replace its contents.

Keep local verification work in `.local/` and packaged releases in `release/`. These folders are excluded from Git. Keep private customer exports and recovery files outside the project.

### Demo records

For a disposable demo Supabase project, run [supabase/demo_seed.sql](supabase/demo_seed.sql) in the SQL Editor after setup and the migrations. Reload the app as a staff user. The seed adds tailoring orders at four stages, customers, fabric stock with two linked tailoring orders, watches and perfume with sales, and expenses. Rerunning it preserves existing seed rows. Dates are relative to the first run.
