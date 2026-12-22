-- 111: groups matched to a listing (assets/og-promo.js, assets/social-groups.js whyNot; mockup ds/mock-groups-match.html).
-- social_groups.types   = what the group is about: flat, house, plot, com (office/shop), park (garage/parking); null = any property.
-- social_groups.segment = 'high' only expensive listings, 'low' only cheap ones; null = any price.
-- social_groups.kind    = re (property ads) | com (a community: expats, a city chat) | flea (general buy and sell).
-- properties.promo_market = where the person looks for buyers: bg | out | all; null = Rada's suggestion.
--   The countries stay in properties.promo_aud (085) next to the audiences in Bulgaria.
-- Safe to run again: only groups without a kind are filled in, so what the admin sets by hand stays.

alter table public.properties add column if not exists promo_market text;
alter table public.properties drop constraint if exists properties_promo_market_check;
alter table public.properties add constraint properties_promo_market_check check (promo_market in ('bg', 'out', 'all'));

alter table public.social_groups
  add column if not exists types text[],
  add column if not exists segment text,
  add column if not exists kind text;
alter table public.social_groups drop constraint if exists social_groups_types_check;
alter table public.social_groups add constraint social_groups_types_check check (types <@ array['flat', 'house', 'plot', 'com', 'park']);
alter table public.social_groups drop constraint if exists social_groups_segment_check;
alter table public.social_groups add constraint social_groups_segment_check check (segment in ('low', 'high'));
alter table public.social_groups drop constraint if exists social_groups_kind_check;
alter table public.social_groups add constraint social_groups_kind_check check (kind in ('re', 'com', 'flea'));

-- First fill from the group's name. Careful on purpose: a name with a general word ("имоти", "недвижимость", "property")
-- gets no type, and a flats group also takes houses, because people post both there.
with n as (
  select id, lower(coalesce(name, '')) as t from public.social_groups where kind is null
), w as (
  select id, t,
    t ~ '(имот|недвиж|immobil|property|properties|real estate|realty|immobilier|נדל)' as gen,
    t ~ '(апартамент|квартир|студи[ояи]|гарсониер|apartment|flats|wohnung|appartement)' as flat,
    t ~ '(къщ|вили|вилла|дома |дома$|\mhouse|villa|häuser|haus |maison)' as house,
    t ~ '(парцел|участ[ъо]?к|земя|земедел|ниви|land for sale|plots|grundst)' as plot,
    t ~ '(офис|магазини|търговски|коммерч|commercial|office)' as com,
    t ~ '(паркомяст|паркомест|гараж|parking|garage)' as park
  from n
)
update public.social_groups g set
  types = case when w.gen or not (w.flat or w.house or w.plot or w.com or w.park) then null
    else array_remove(array[case when w.flat then 'flat' end, case when w.house or w.flat then 'house' end, case when w.plot then 'plot' end,
      case when w.com then 'com' end, case when w.park then 'park' end], null) end,
  segment = case when w.t ~ '(луксоз|люкс|luxury|премиум|premium)' then 'high' end,
  kind = case when w.gen or w.flat or w.house or w.plot or w.com or w.park or w.t ~ '(наем|аренд|rent|miete)' then 're'
    when w.t ~ '(обяв|объявлен|продав|купув|куплю|барахол|базар|kleinanz|marketplace|buy|sell|flohmarkt)' then 'flea' else 'com' end
from w where w.id = g.id;
