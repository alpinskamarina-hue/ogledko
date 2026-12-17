-- Огледко Pro: вътрешен номер на имота (2026-12-17).
-- Брокерът или агенцията вписва свой номер по своята система (напр. «А-125», «2024/17»).
-- Вижда се само в кабинета: на брокера и на колегите от агенцията (по същите RLS правила като имота).
-- Не излиза навън: портал, жива връзка, подборки, PDF, фидове и секретарят ползват само нашия номер (code, 060_listing_no.sql).
alter table public.properties add column if not exists internal_no text;
alter table public.properties drop constraint if exists properties_internal_no_len;
alter table public.properties add constraint properties_internal_no_len check (internal_no is null or char_length(internal_no) <= 40);
create index if not exists properties_internal_no_idx on public.properties (owner_id, lower(internal_no)) where internal_no is not null;
