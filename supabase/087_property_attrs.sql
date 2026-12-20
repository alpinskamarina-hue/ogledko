-- Свои поля для каждого типа недвижимости (assets/og-types.js).
-- Общие поля остаются колонками (rooms, area, floor, construction, furniture, house_floors),
-- особые поля типа (регуляция участка, уровень паркоместа, категория земли, доходность офиса…) — в attrs.
-- Новые типы: «Земеделска земя» и «Паркомясто» (type — свободный text, ограничений нет).
alter table public.properties add column if not exists attrs jsonb not null default '{}'::jsonb;
comment on column public.properties.attrs is 'Поля по типу недвижимости (assets/og-types.js): beds, baths, yard, level, gtype, atype, acat, suit, year, stage, btype, fee, cond, heat, expo, xtra, util, autil, road, gfeat, cfeat, reg, purp, front, kint, dens, hmax, pdoc, terrain, comp, rent_in';
