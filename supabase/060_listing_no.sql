-- 060: номер на обява VAR-10457 (2026-12-15). Additive; safe to re-run.
-- Цифрите (listing_no) са един общ пореден номер за всички обяви (Pro, Owner), от 10001, никога не се повтарят и не се менят.
-- Буквите са кодът на града (city_codes, 3 латински букви; непознат град → първите 3 букви на латиница; без град → BG).
-- properties.code = '<КОД>-<номер>' се попълва от тригер при всяко записване; ако градът се смени, старият код отива в old_codes.
-- По номера публично се отваря само това, което е на портала (проверката е във функцията telegram, ?no=).

create table if not exists public.city_codes (key text primary key, code text not null check (code ~ '^[A-Z]{3}$'));
alter table public.city_codes enable row level security;
drop policy if exists "city codes read" on public.city_codes;
create policy "city codes read" on public.city_codes for select to anon, authenticated using (true);
grant select on public.city_codes to anon, authenticated;
insert into public.city_codes (key, code) values
('варна','VAR'),
('varna','VAR'),
('аксаково','AKS'),
('aksakovo','AKS'),
('белослав','BEL'),
('beloslav','BEL'),
('бяла','BYA'),
('byala','BYA'),
('ветрино','VET'),
('vetrino','VET'),
('вълчи дол','VDL'),
('валчи дол','VDL'),
('valchi dol','VDL'),
('девня','DEV'),
('devnya','DEV'),
('долни чифлик','DCH'),
('dolni chiflik','DCH'),
('дългопол','DLG'),
('дылгопол','DLG'),
('dalgopol','DLG'),
('провадия','PRV'),
('provadia','PRV'),
('суворово','SUV'),
('suvorovo','SUV'),
('игнатиево','IGN'),
('ignatievo','IGN'),
('златни пясъци','ZPY'),
('золотые пески','ZPY'),
('golden sands','ZPY'),
('св. константин и елена','SKE'),
('st. constantine and helena','SKE'),
('камчия','KAM'),
('kamchia','KAM'),
('шкорпиловци','SHK'),
('шкорпиловцы','SHK'),
('shkorpilovtsi','SHK'),
('старо оряхово','SOR'),
('staro oryahovo','SOR'),
('балчик','BAL'),
('balchik','BAL'),
('албена','ALB'),
('albena','ALB'),
('кранево','KRV'),
('kranevo','KRV'),
('каварна','KAV'),
('kavarna','KAV'),
('шабла','SHB'),
('shabla','SHB'),
('бургас','BUR'),
('burgas','BUR'),
('айтос','AYT'),
('aytos','AYT'),
('камено','KMN'),
('kameno','KMN'),
('карнобат','KRN'),
('karnobat','KRN'),
('малко търново','MTR'),
('малко тырново','MTR'),
('malko tarnovo','MTR'),
('несебър','NES'),
('несебр','NES'),
('nessebar','NES'),
('поморие','POM'),
('pomorie','POM'),
('приморско','PRM'),
('primorsko','PRM'),
('руен','RUE'),
('ruen','RUE'),
('созопол','SOZ'),
('созополь','SOZ'),
('sozopol','SOZ'),
('средец','SRD'),
('sredets','SRD'),
('сунгурларе','SNG'),
('sungurlare','SNG'),
('царево','TSA'),
('tsarevo','TSA'),
('ахелой','AHL'),
('aheloy','AHL'),
('ахтопол','AHT'),
('ahtopol','AHT'),
('българово','BLG'),
('болгарово','BLG'),
('balgarovo','BLG'),
('китен','KIT'),
('kiten','KIT'),
('лозенец','LOZ'),
('lozenets','LOZ'),
('обзор','OBZ'),
('obzor','OBZ'),
('равда','RAV'),
('ravda','RAV'),
('свети влас','SVL'),
('святой влас','SVL'),
('sveti vlas','SVL'),
('слънчев бряг','SBR'),
('солнечный берег','SBR'),
('sunny beach','SBR'),
('черноморец','CHM'),
('chernomorets','CHM'),
('каблешково','KBL'),
('kableshkovo','KBL'),
('елените','ELN'),
('elenite','ELN'),
('синеморец','SNM'),
('sinemorets','SNM'),
('софия','SOF'),
('пловдив','PLD'),
('русе','RSE'),
('стара загора','SZG'),
('плевен','PLV'),
('велико търново','VTR'),
('шумен','SHU'),
('добрич','DOB'),
('сливен','SLN'),
('ямбол','YAM'),
('хасково','HAS'),
('благоевград','BLA'),
('пазарджик','PAZ'),
('габрово','GAB'),
('банско','BAN'),
('боровец','BOR'),
('пампорово','PAM'),
('сандански','SAN'),
('велинград','VEL'),
('кюстендил','KUS'),
('перник','PER'),
('враца','VRA'),
('монтана','MON'),
('видин','VID'),
('ловеч','LOV'),
('търговище','TRG'),
('разград','RAZ'),
('силистра','SIL'),
('кърджали','KRD'),
('смолян','SML'),
('sofia','SOF'),
('sofiya','SOF'),
('plovdiv','PLD'),
('ruse','RSE'),
('rousse','RSE'),
('bansko','BAN'),
('veliko tarnovo','VTR'),
('stara zagora','SZG'),
('nesebar','NES')
on conflict (key) do update set code = excluded.code;

create or replace function public.og_city_code(c text) returns text
language plpgsql stable set search_path = '' as $$
declare k text; r text; t text;
begin
  k := regexp_replace(lower(replace(coalesce(c, ''), 'ё', 'е')), '^(гр\.|град|с\.|село|к\.к\.|кк)\s*', '');
  k := btrim(regexp_replace(k, '[-\s]+', ' ', 'g'));
  if k = '' then return 'BG'; end if;
  select code into r from public.city_codes where key = k;
  if r is not null then return r; end if;
  -- официална транслитерация (кратка), после първите 3 латински букви
  t := k;
  t := replace(replace(replace(replace(replace(replace(t, 'щ', 'sht'), 'ж', 'zh'), 'ч', 'ch'), 'ш', 'sh'), 'ю', 'yu'), 'я', 'ya');
  t := replace(replace(t, 'ц', 'ts'), 'х', 'h');
  t := translate(t, 'абвгдезийклмнопрстуфъьыэ', 'abvgdeziyklmnoprstufayye');
  t := upper(regexp_replace(t, '[^a-z]', '', 'g'));
  if length(t) < 3 then return 'BG'; end if;
  return left(t, 3);
end $$;
grant execute on function public.og_city_code(text) to anon, authenticated;

create sequence if not exists public.listing_no_seq start 10001 minvalue 10001;
alter table public.properties add column if not exists listing_no bigint;
alter table public.properties add column if not exists old_codes text[] not null default '{}';

-- Старите обяви получават номера по реда на създаване; старите кодове (OG-101 и т.н., не бяха уникални) се заменят.
-- properties_touch е изключен за момента, за да не се мени updated_at (от него зависи «свежестта» на портала).
alter table public.properties disable trigger properties_touch;
update public.properties p set listing_no = s.n, code = public.og_city_code(p.city) || '-' || s.n
  from (select id, nextval('public.listing_no_seq') as n from (select id from public.properties where listing_no is null order by created_at, id) o) s
 where p.id = s.id;
alter table public.properties enable trigger properties_touch;
alter table public.properties alter column listing_no set default nextval('public.listing_no_seq');
alter table public.properties alter column listing_no set not null;
create unique index if not exists properties_listing_no_key on public.properties(listing_no);
create index if not exists properties_old_codes_idx on public.properties using gin(old_codes);

create or replace function public.properties_listing_code() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then new.listing_no := old.listing_no; new.old_codes := old.old_codes; end if; -- номерът не се мени
  if new.listing_no is null then new.listing_no := nextval('public.listing_no_seq'); end if;
  new.code := public.og_city_code(new.city) || '-' || new.listing_no;
  if tg_op = 'UPDATE' and old.code ~ '^[A-Z]{2,3}-[0-9]{5,}$' and old.code <> new.code and not (old.code = any(new.old_codes)) then
    new.old_codes := array_append(new.old_codes, old.code);
  end if;
  new.old_codes := array_remove(new.old_codes, new.code);
  return new;
end $$;
drop trigger if exists properties_listing_code on public.properties;
create trigger properties_listing_code before insert or update on public.properties
  for each row execute function public.properties_listing_code();

-- Суперадмин: номерът в списъка с обяви (058 + code/listing_no/old_codes).
create or replace function public.admin_props() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object(
      'id', x.id, 'owner_id', x.owner_id, 'owner', o.full_name, 'agency', o.agency, 'kind', o.kind, 'by_owner', x.by_owner,
      'code', x.code, 'listing_no', x.listing_no, 'old_codes', x.old_codes,
      'deal', x.deal, 'type', x.type, 'rooms', x.rooms, 'district', x.district, 'city', x.city, 'price', x.price, 'status', x.status,
      'published_at', x.published_at, 'created_at', x.created_at, 'updated_at', x.updated_at, 'photo', x.photos->>0,
      'share_token', x.share_token, 'on_portal', x.on_portal, 'alo_consent_at', x.alo_consent_at, 'alo_nodup', x.alo_nodup,
      'mod_hidden_at', x.mod_hidden_at, 'mod_reason', x.mod_reason, 'mod_by_block', x.mod_by_block,
      'views', (select count(*) from public.property_views v where v.property_id = x.id)) order by x.created_at desc)
    from public.properties x join public.profiles o on o.id = x.owner_id), '[]'::jsonb);
end $$;

select count(*) as listings, min(listing_no), max(listing_no) from public.properties;
