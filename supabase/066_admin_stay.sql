-- 066: суперадмин · посуточная аренда Owner (2026-12-15). Additive only, needs 061–065.
-- admin_stay(from, to): objects with settings and problems, bookings and cleanings of the period (daily stats are counted in /adm/).
-- admin_stay_set / admin_stay_booking: the admin fixes settings or a booking; every change goes to admin_log.
-- Guest identity data (passport, ЕГН) never leaves here: only how many guests are filled and sent to ЕСТИ.

create or replace function public.admin_stay(p_from date, p_to date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  if p_to < p_from or p_to - p_from > 400 then raise exception 'bad period'; end if;
  return jsonb_build_object(
    'props', coalesce((select jsonb_agg(jsonb_build_object(
        'id', x.id, 'code', x.code, 'type', x.type, 'rooms', x.rooms, 'district', x.district, 'city', x.city, 'photo', x.photos->>0,
        'share_token', x.share_token, 'owner_id', x.owner_id, 'owner', o.full_name,
        'enabled', s.enabled, 'base_price', s.base_price, 'weekend_add', s.weekend_add, 'seasons', s.seasons, 'min_nights', s.min_nights,
        'max_guests', s.max_guests, 'cleaning_fee', s.cleaning_fee, 'rada_guests', s.rada_guests, 'long_from', s.long_from, 'long_pct', s.long_pct,
        'sync_booking', s.sync_booking, 'sync_airbnb', s.sync_airbnb,
        'has_booking', s.ical_booking is not null, 'has_airbnb', s.ical_airbnb is not null, 'synced_at', s.synced_at, 'sync_error', s.sync_error,
        'pay_mode', s.pay_mode, 'prepay_pct', s.prepay_pct, 'cancel_policy', s.cancel_policy,
        'esti', s.esti_uin is not null and s.esti_uin <> '', 'cat_kind', s.cat_kind, 'tax_rate', s.tax_rate, 'nap_mode', s.nap_mode,
        'since', s.created_at,
        'cleaners', (select count(*) from public.stay_cleaners c where c.owner_id = x.owner_id),
        'clean_overdue', (select count(*) from public.stay_cleanings c where c.property_id = x.id and c.status in ('planned','sent') and c.day < current_date),
        'last_clean', (select max(c.day) from public.stay_cleanings c where c.property_id = x.id and c.status = 'done'),
        'tax_unpaid', (select coalesce(sum(t.amount), 0) from public.stay_tax t where t.property_id = x.id and t.paid_at is null and t.ym < to_char(current_date, 'YYYY-MM')),
        'tax_unpaid_n', (select count(*) from public.stay_tax t where t.property_id = x.id and t.paid_at is null and coalesce(t.amount, 0) > 0 and t.ym < to_char(current_date, 'YYYY-MM'))
      ) order by x.city, x.created_at)
      from public.stay_settings s join public.properties x on x.id = s.property_id join public.profiles o on o.id = x.owner_id), '[]'::jsonb),
    'bookings', coalesce((select jsonb_agg(jsonb_build_object(
        'id', b.id, 'property_id', b.property_id, 'source', b.source, 'status', b.status, 'check_in', b.check_in, 'check_out', b.check_out,
        'guest', split_part(coalesce(b.guest_name, ''), ' ', 1), 'guests', b.guests, 'total', b.total, 'paid', b.paid, 'paid_amount', b.paid_amount,
        'pay_method', b.pay_method, 'deposit_state', b.deposit_state, 'note', b.note, 'created_at', b.created_at, 'cancelled_at', b.cancelled_at,
        'refund_eur', b.refund_eur,
        'guests_filled', (select count(*) from public.stay_guests g where g.booking_id = b.id),
        'guests_esti', (select count(*) from public.stay_guests g where g.booking_id = b.id and g.esti_at is not null and not g.esti_dirty))
        order by b.check_in)
      from public.stay_bookings b
      where (b.check_out > p_from and b.check_in <= p_to) or (b.created_at::date between p_from and p_to) or (b.cancelled_at::date between p_from and p_to)), '[]'::jsonb),
    'cleanings', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'property_id', c.property_id, 'booking_id', c.booking_id, 'day', c.day,
        'status', c.status, 'fee', c.fee, 'fee_paid', c.fee_paid, 'done_at', c.done_at) order by c.day)
      from public.stay_cleanings c where c.day between p_from and p_to or (c.status in ('planned','sent') and c.day < current_date)), '[]'::jsonb)
  );
end $$;

create or replace function public.admin_stay_set(pid uuid, patch jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare s public.stay_settings; o uuid; d jsonb := '{}'::jsonb; k text;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  select * into s from public.stay_settings where property_id = pid;
  if s.property_id is null then raise exception 'no such stay'; end if;
  for k in select jsonb_object_keys(patch) loop
    if k not in ('base_price','weekend_add','min_nights','cleaning_fee','enabled','rada_guests','clear_sync') then raise exception 'bad field %', k; end if;
  end loop;
  update public.stay_settings set
    base_price   = case when patch ? 'base_price' then nullif(patch->>'base_price', '')::numeric else base_price end,
    weekend_add  = case when patch ? 'weekend_add' then coalesce(nullif(patch->>'weekend_add', '')::numeric, 0) else weekend_add end,
    min_nights   = case when patch ? 'min_nights' then (patch->>'min_nights')::int else min_nights end,
    cleaning_fee = case when patch ? 'cleaning_fee' then nullif(patch->>'cleaning_fee', '')::numeric else cleaning_fee end,
    enabled      = case when patch ? 'enabled' then (patch->>'enabled')::boolean else enabled end,
    rada_guests  = case when patch ? 'rada_guests' then (patch->>'rada_guests')::boolean else rada_guests end,
    sync_error   = case when coalesce((patch->>'clear_sync')::boolean, false) then null else sync_error end,
    synced_at    = case when coalesce((patch->>'clear_sync')::boolean, false) then null else synced_at end,  -- the 5-minute cron pulls it again
    updated_at   = now()
  where property_id = pid;
  for k in select jsonb_object_keys(patch) loop
    d := d || jsonb_build_object(k, jsonb_build_object('from', to_jsonb(s) -> (case k when 'clear_sync' then 'sync_error' else k end), 'to', patch -> k));
  end loop;
  select owner_id into o from public.properties where id = pid;
  perform private.admin_note(o, pid, 'owner', 'stay_set', d);
end $$;

create or replace function public.admin_stay_booking(bid uuid, patch jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare b public.stay_bookings; d jsonb := '{}'::jsonb; k text;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  select * into b from public.stay_bookings where id = bid;
  if b.id is null then raise exception 'no such booking'; end if;
  for k in select jsonb_object_keys(patch) loop
    if k not in ('status','check_in','check_out','guests','total','paid_amount','paid','note') then raise exception 'bad field %', k; end if;
  end loop;
  if patch ? 'status' and patch->>'status' not in ('confirmed','cancelled') then raise exception 'bad status'; end if;
  if patch ? 'paid' and patch->>'paid' not in ('no','part','full','ext') then raise exception 'bad paid'; end if;
  update public.stay_bookings set
    status      = coalesce(patch->>'status', status),
    check_in    = coalesce((patch->>'check_in')::date, check_in),
    check_out   = coalesce((patch->>'check_out')::date, check_out),
    guests      = case when patch ? 'guests' then nullif(patch->>'guests', '')::int else guests end,
    total       = case when patch ? 'total' then nullif(patch->>'total', '')::numeric else total end,
    paid_amount = case when patch ? 'paid_amount' then coalesce(nullif(patch->>'paid_amount', '')::numeric, 0) else paid_amount end,
    paid        = coalesce(patch->>'paid', paid),
    note        = case when patch ? 'note' then left(patch->>'note', 1000) else note end,
    updated_at  = now()
  where id = bid;
  for k in select jsonb_object_keys(patch) loop
    d := d || jsonb_build_object(k, jsonb_build_object('from', to_jsonb(b) -> k, 'to', patch -> k));
  end loop;
  perform private.admin_note(b.owner_id, b.property_id, 'owner', 'stay_booking', d || jsonb_build_object('dates', b.check_in || '…' || b.check_out));
end $$;

revoke all on function public.admin_stay(date, date) from public, anon;
revoke all on function public.admin_stay_set(uuid, jsonb) from public, anon;
revoke all on function public.admin_stay_booking(uuid, jsonb) from public, anon;
grant execute on function public.admin_stay(date, date) to authenticated;
grant execute on function public.admin_stay_set(uuid, jsonb) to authenticated;
grant execute on function public.admin_stay_booking(uuid, jsonb) to authenticated;

select 'ok' as admin_stay;
