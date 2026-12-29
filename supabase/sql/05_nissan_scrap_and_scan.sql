/* Nissan app 4.2: Scrap tab and Scan tab. Read-only, service role only (called by the nissan-hub edge function).
   nissan_app_scrap()        by month for 15 months, and by item for units received in the last 12 months. From nissan_units / nissan_daily (nightly).
   nissan_app_unit(control)  one Control #, back to Aug 2023: when it came in, what became of it */
create or replace function public.nissan_app_scrap() returns json
language sql stable set search_path = public as $$
  with t as (select (now() at time zone 'America/Chicago')::date d),
  m as (
    select date_trunc('month', n.d)::date m, left(n.unit_type, 1) ty, sum(inbound) i, sum(cohort_scrapped) cs, sum(cohort_out) co,
           sum(scrap_load + scrap_ref) s, sum(shipped) o
      from public.nissan_daily n, t where n.d >= (date_trunc('month', t.d) - interval '14 months')::date and n.d <= t.d group by 1, 2
  ),
  chm as materialized (select * from public.nissan_chassis_map()),
  y as (
    select u.item_nm, left(u.unit_type, 1) ty, count(*) i, count(*) filter (where disposition = 'SCRAP') s, count(*) filter (where disposition = 'ON HAND') h
      from public.nissan_units u, t where u.inbound_date > (t.d - interval '1 year')::date and u.unit_type in ('ENGINE', 'TRANSMISSION') group by 1, 2
  ),
  a as (
    select left(u.unit_type, 1) ty, count(*) n, percentile_cont(0.5) within group (order by u.days_to_out) med
      from public.nissan_units u, t where u.disposition = 'SCRAP' and u.out_date > t.d - 90 and u.unit_type in ('ENGINE', 'TRANSMISSION') group by 1
  )
  select json_build_object(
    'synced_at', (select last_synced_at from public.nissan_sync_meta where id = 1),
    'months', coalesce((select json_agg(json_build_array(m, ty, i, cs, co, s, o) order by m, ty) from m), '[]'::json),
    'items', coalesce((select json_agg(json_build_array(y.item_nm, y.ty, coalesce(chm.chassis, ''), y.i, y.s, y.h) order by y.i desc) from y left join chm on chm.item_norm = y.item_nm), '[]'::json),
    'days', coalesce((select json_object_agg(ty, round(med)) from a), '{}'::json))
$$;

create or replace function public.nissan_app_unit(p_control bigint) returns json
language sql stable set search_path = public as $$
  select json_build_object('item', u.item_nm, 'ds', u.item_desc, 'ty', left(u.unit_type, 1), 'in', u.inbound_date, 'what', u.disposition,
                           'out', u.out_date, 'ref', u.ref_num, 'now', u.final_lwh, 'first', u.root_lwh)
    from public.nissan_units u where u.root_lwh = p_control or u.final_lwh = p_control
   order by (u.final_lwh = p_control) desc limit 1
$$;

revoke all on function public.nissan_app_scrap(), public.nissan_app_unit(bigint) from public, anon, authenticated;
grant execute on function public.nissan_app_scrap(), public.nissan_app_unit(bigint) to service_role;
