# Shop database recovery

The Settings JSON export is an application snapshot for inspection. It omits database schema, constraints, policies, auth state and object files. The app does not import it. Keep a database dump for recovery.

## Supabase project to project

1. Create a separate, empty Supabase project. Record the source and target project references, PostgreSQL versions, extensions and app migration revision. Use the dashboard's direct or session-pooler connection strings. Keep passwords outside Git. For a consistent drill, pause incoming shop writes during the dumps and source validation.
2. In a private backup directory, set SOURCE_DB_URL and TARGET_DB_URL in the PowerShell environment. Confirm they refer to different projects. Follow the official migration guide for extensions, optional migration history, custom roles, Auth settings, Storage objects and Vault keys as applicable.
3. Export roles, schema and data. Stop on the first failure.

~~~powershell
supabase db dump --db-url $env:SOURCE_DB_URL -f roles.sql --role-only
if ($LASTEXITCODE) { throw 'Role dump failed' }
supabase db dump --db-url $env:SOURCE_DB_URL -f schema.sql
if ($LASTEXITCODE) { throw 'Schema dump failed' }
supabase db dump --db-url $env:SOURCE_DB_URL -f data.sql --use-copy --data-only
if ($LASTEXITCODE) { throw 'Data dump failed' }
~~~

4. With the target project reference verified, restore into the empty target using the transaction below. For Vault or column encryption, use the separate procedure in the official guide.

~~~powershell
psql -X --single-transaction -v ON_ERROR_STOP=1 --dbname=$env:TARGET_DB_URL -f roles.sql -f schema.sql -c "SET session_replication_role = replica" -f data.sql
if ($LASTEXITCODE) { throw 'Restore failed' }
~~~

5. Run the following on both databases and compare results. Also compare row counts for every shop table, foreign keys, grants and RLS policies. Point a separate app instance at the target. Sign in as a test staff user, open a known order and confirm its measurements, delivery state, payments, receipts and report totals. Verify access restrictions with a signed-out session. Keep the original shop connection active until these checks pass.

~~~sql
select count(*), sum(total_amount), sum(paid_amount), sum(balance_amount),
       sum(material_cost), sum(labor_cost) from public.orders;
select count(*), sum(total_amount), sum(paid_amount), sum(balance_amount)
from public.product_sales;
select count(*), sum(amount) from public.expenses;
~~~

Use the Supabase project backup or CLI artifacts as the recovery source. Protect and expire copies containing customer data according to shop policy. [Supabase project backup and restore](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore)

## Verification performed

A local PostgreSQL 17.5 drill used two disposable databases, shop_source and shop_restored, with synthetic customers, orders and a partial retail payment. The new cost migration ran against the source. A custom-format pg_dump archive was restored with pg_restore --single-transaction --exit-on-error into the empty second database. The source and restored order-row checksums matched, along with the following totals.

| Measure | Restored |
|---|---:|
| Customers | 1,000 |
| Orders | 10,000 |
| Tailoring billed / paid / balance | 12,000,000 / 4,000,000 / 8,000,000 |
| Recorded material / labor costs | 600,000 / 1,000,000 |
| Retail payment on a 1,000 sale | 400 |

This drill verifies PostgreSQL data, the cost migration, and database-to-database restore on the fixture. Hosted Supabase roles, Auth, RLS, Storage and the shop's real backup still need the project-to-project acceptance test above. No live project was accessed.

## History loading baseline

A loopback fixture served 10,000 orders spanning 720 dates, 1,000 customers, 2,000 retail sales and 500 expenses. The application ran its normal paginated synchronization, mapped database rows, calculated Overview figures and rendered its initial HTML. Five runs in milliseconds were 414, 177, 174, 168 and 260 (median 177). This excludes browser paint, Supabase network latency and production RLS overhead. Separately, local PostgreSQL read and JSON transfer of the 10,000 restored orders via psql took 512 ms including client startup.
