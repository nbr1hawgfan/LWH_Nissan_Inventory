/* Nissan app: nissan_app_moves() also shows scrap loads missing from transaction_history, taken from nissan_units. Replaces the version in 04. Read-only.
   First case: freight bill 1207109, 169 units, Nov 25 2026. */
create or replace function public.nissan_app_moves() returns json
language sql stable set search_path = public as $$
  with tx as materialized (
    select th.lwh_id, left(th.transaction_type, 1) dir, th.transaction_date d, coalesce(trim(th.bill_to_ref), '') ref, th.inv_receipt rc,
           coalesce(trim(th.item_number), '') item, trim(th.item_description) ds, coalesce(trim(th.customer_id), '') ra, coalesce(trim(th.unique2), '') sn,
           case when trim(th.made_from) ~ '^\d{1,18}$' then trim(th.made_from)::bigint else 0 end mf, coalesce(trim(th.lot_number), '') fc
      from public.transaction_history th
     where upper(trim(th.customer)) = 'NISSAN' and th.transaction_type in ('Inbound', 'Outbound')
       and th.transaction_date between (now() at time zone 'America/Chicago')::date - 89 and (now() at time zone 'America/Chicago')::date
       and th.lwh_id is not null
  ),
  /* scrap loads the unit history has but BirdsEye's transaction list left out; each drops off by itself once the list has the load */
  gap as materialized (
    select u.* from public.nissan_units u
     where u.disposition = 'SCRAP' and u.out_pro is not null and u.final_lwh is not null
       and u.out_date between (now() at time zone 'America/Chicago')::date - 89 and (now() at time zone 'America/Chicago')::date
       and not exists (select 1 from public.transaction_history h where h.inv_receipt = u.out_pro and h.transaction_type = 'Outbound')
  ),
  came as (select distinct on (x.lwh_id) x.* from tx x join gap on gap.root_lwh = x.lwh_id where x.dir = 'I' order by x.lwh_id, x.d desc),
  fill as (
    select g.final_lwh lwh_id, 'O'::text dir, g.out_date d, coalesce(trim(g.ref_num), '') ref, g.out_pro rc,
           coalesce(nullif(c.item, ''), g.item_nm, '') item, coalesce(c.ds, trim(g.item_desc)) ds, coalesce(c.ra, '') ra, coalesce(c.sn, '') sn,
           g.root_lwh mf, coalesce(c.fc, '') fc
      from gap g left join came c on c.lwh_id = g.root_lwh
     where not exists (select 1 from tx x where x.lwh_id = g.final_lwh and x.dir = 'O')
  ),
  t as materialized (select * from tx union all select * from fill),
  l as materialized (
    select row_number() over (order by d, dir, ref, rc) - 1 k, d, dir, ref, rc, count(*) n from t group by d, dir, ref, rc
  ),
  w as (
    select x.rc, max(ld.shipper) s, max(ld.consignee) c
      from (select distinct rc from l where rc is not null) x join public.load_details ld on ld.pro_number = x.rc::text group by x.rc
  ),
  v as (select v3->'category' r from public.cust_app_customers where code = 'NISSAN'),
  chm as materialized (select * from public.nissan_chassis_map()),
  it as materialized (
    select row_number() over (order by g.item) - 1 k, g.item, g.ds, public.cust3_category((select r from v), g.item, '') cat, coalesce(chm.chassis, '') ch
      from (select item, max(ds) ds from t group by item) g
      left join chm on chm.item_norm = upper(regexp_replace(g.item, '[-. ]', '', 'g'))
  ),
  r as materialized (
    select row_number() over (order by t.d desc, t.lwh_id desc) rn, t.*, l.k lk, it.k ik
      from t join l on l.d = t.d and l.dir = t.dir and l.ref = t.ref and l.rc is not distinct from t.rc join it on it.item = t.item
  )
  select json_build_object(
    'items', coalesce((select json_agg(json_build_array(item, ds, cat, ch) order by k) from it), '[]'::json),
    'loads', coalesce((select json_agg(json_build_array(l.d, l.dir, l.ref, l.rc, w.s, w.c, l.n) order by l.k) from l left join w on w.rc = l.rc), '[]'::json),
    'level', coalesce((select json_agg(json_build_array(d, h) order by d) from (
                select d, sum(on_hand_end) h from public.nissan_daily where d >= (now() at time zone 'America/Chicago')::date - 89 group by d) x), '[]'::json),
    'tx', (select json_build_object(
        'l',  coalesce(json_agg(lk order by rn), '[]'::json), 'it', coalesce(json_agg(ik order by rn), '[]'::json),
        'ra', coalesce(json_agg(ra order by rn), '[]'::json), 'sn', coalesce(json_agg(sn order by rn), '[]'::json),
        'id', coalesce(json_agg(lwh_id order by rn), '[]'::json), 'mf', coalesce(json_agg(mf order by rn), '[]'::json),
        'fc', coalesce(json_agg(fc order by rn), '[]'::json)) from r))
$$;

revoke all on function public.nissan_app_moves() from public, anon, authenticated;
grant execute on function public.nissan_app_moves() to service_role;
