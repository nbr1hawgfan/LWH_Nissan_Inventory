/* Applied 2026-11-28 (see Supabase migration history):
   - inventory_add_bill_to_ref_inbound_shipper : current_inventory.bill_to_ref, inbound_shipper (current_inventory.sql 2.4)
   - cust3_origin_billtoref_sn_color : origin (v3.origin = shipper), Bill-To Ref from the unit, sn: and color: filters
   - cust_unit_events_history : cust_unit_events (kept forever), upsert/mark functions, cust3_unit_history()
   - cfmoto_customer_v3 : CFMOTO customer row + v3 config, WHSE30 = 8501 State Hwy 45
   CFMoto config: select v3 from cust_app_customers where code = 'CFMOTO';  */
