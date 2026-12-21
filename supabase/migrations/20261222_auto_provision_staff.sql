-- Requires Supabase Auth "Write audit logs to the database".
begin;
create or replace function public.shop_admin_created_email_target(event_data jsonb)
returns text language sql immutable set search_path = '' as $$
  select case when event_data->>'action' = 'user_signedup'
    and event_data->>'actor_id' = '00000000-0000-0000-0000-000000000000'
    and event_data->>'actor_username' in ('service_role','supabase_admin')
    and event_data#>>'{traits,provider}' = 'email'
    then event_data#>>'{traits,user_id}' end
$$;

create or replace function public.enroll_shop_admin_created_email()
returns trigger language plpgsql set search_path = '' as $$
declare target text := public.shop_admin_created_email_target(new.payload::jsonb);
begin
  if target is not null then
    update auth.users u
      set raw_app_meta_data = coalesce(u.raw_app_meta_data,'{}'::jsonb) || '{"shop_staff":true}'::jsonb
      where u.id::text = target and not coalesce(u.is_anonymous,false)
        and not (coalesce(u.raw_app_meta_data,'{}'::jsonb) ? 'shop_staff');
  end if;
  return null;
end;
$$;
revoke all on function public.shop_admin_created_email_target(jsonb), public.enroll_shop_admin_created_email() from public, anon, authenticated;
grant execute on function public.shop_admin_created_email_target(jsonb), public.enroll_shop_admin_created_email() to supabase_auth_admin;
drop trigger if exists enroll_shop_admin_created_email on auth.audit_log_entries;
create constraint trigger enroll_shop_admin_created_email after insert on auth.audit_log_entries
deferrable initially deferred for each row execute function public.enroll_shop_admin_created_email();

-- Only enroll existing identities with a retained, matching administrator creation event.
update auth.users u
set raw_app_meta_data = coalesce(u.raw_app_meta_data,'{}'::jsonb) || '{"shop_staff":true}'::jsonb
where not coalesce(u.is_anonymous,false) and not (coalesce(u.raw_app_meta_data,'{}'::jsonb) ? 'shop_staff')
and u.id::text in (select public.shop_admin_created_email_target(a.payload::jsonb) from auth.audit_log_entries a);
commit;
