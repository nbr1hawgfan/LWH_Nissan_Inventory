/* Nissan app 4.0 (question-first). Read-only: two functions for the nissan-hub edge function, nothing existing is changed.
   Both answer with one array per column so 25k live units and 90 days of movement stay small on the way to the phone.
   nissan_app_live()   every live unit (cust3_inventory) + its item list
   nissan_app_moves()  every unit in or out in the last 90 days, the loads they moved on, and units on hand by day */
create or replace function public.nissan_app_live() returns json
language sql stable set search_path = public as $$
  with i as materialized (
    select row_number() over (order by (x.customer_id = ''), x.date_received desc, x.lwh_id desc) rn, x.*
      from public.cust3_inventory('NISSAN') x
  ),
  it as materialized (
    select row_number() over (order by item_number) - 1 k, item_number, max(item_description) ds, max(category) cat, max(chassis) ch
      from i group by item_number
  )
  select json_build_object(
    'today', (now() at time zone 'America/Chicago')::date,
    'synced_at', (select max(synced_at) from i),
    'items', coalesce((select json_agg(json_build_array(item_number, ds, cat, ch) order by k) from it), '[]'::json),
    'inv', (select json_build_object(
        'it',  coalesce(json_agg(it.k order by rn), '[]'::json),            'bay', coalesce(json_agg(bay order by rn), '[]'::json),
        'id',  coalesce(json_agg(lwh_id order by rn), '[]'::json),          'ra',  coalesce(json_agg(customer_id order by rn), '[]'::json),
        'rc',  coalesce(json_agg(inv_receipt order by rn), '[]'::json),     'fc',  coalesce(json_agg(lot_number order by rn), '[]'::json),
        'dl',  coalesce(json_agg(lot_additional order by rn), '[]'::json),  'sn',  coalesce(json_agg(unique2 order by rn), '[]'::json),
        'mi',  coalesce(json_agg(unique3 order by rn), '[]'::json),         'vd',  coalesce(json_agg(vendor order by rn), '[]'::json),
        'd',   coalesce(json_agg(date_received order by rn), '[]'::json),   'vin', coalesce(json_agg(unique7 order by rn), '[]'::json),
        's2',  coalesce(json_agg(unique8 order by rn), '[]'::json),         'nt',  coalesce(json_agg(unique5 order by rn), '[]'::json),
        'pk',  coalesce(json_agg(unique6 order by rn), '[]'::json),         'ref', coalesce(json_agg(bill_to_ref order by rn), '[]'::json),
        'wh',  coalesce(json_agg(location_code order by rn), '[]'::json))
      from i join it using (item_number)))
$$;

create or replace function public.nissan_app_moves() returns json
language sql stable set search_path = public as $$
  with t as materialized (
    select th.lwh_id, left(th.transaction_type, 1) dir, th.transaction_date d, coalesce(trim(th.bill_to_ref), '') ref, th.inv_receipt rc,
           coalesce(trim(th.item_number), '') item, trim(th.item_description) ds, coalesce(trim(th.customer_id), '') ra, coalesce(trim(th.unique2), '') sn,
           case when trim(th.made_from) ~ '^\d{1,18}$' then trim(th.made_from)::bigint else 0 end mf, coalesce(trim(th.lot_number), '') fc
      from public.transaction_history th
     where upper(trim(th.customer)) = 'NISSAN' and th.transaction_type in ('Inbound', 'Outbound')
       and th.transaction_date between (now() at time zone 'America/Chicago')::date - 89 and (now() at time zone 'America/Chicago')::date
       and th.lwh_id is not null
  ),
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

revoke all on function public.nissan_app_live(), public.nissan_app_moves() from public, anon, authenticated;
grant execute on function public.nissan_app_live(), public.nissan_app_moves() to service_role;
