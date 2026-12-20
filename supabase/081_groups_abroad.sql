-- 081: groups for buyers from abroad (Germany first) and group rules as fields, not free text.
-- country: whose buyers read the group ('DE' = Germany, 'INT' = foreigners/expats in Bulgaria, null = local Bulgarian group).
-- ads: may an agent post a listing: ok | admin (ask the admin first) | paid | reply (only as an answer to a question) | no.
-- owner_ok: a private owner may post freely even where ads are restricted for agents.
-- no_link: links are not allowed in the post; price_req: a price is required; min_days: days between two posts of one listing.
-- section: where the post has to go (e.g. 'Kaufen & Verkaufen'); must_join: join the group first; risk: low | mid | high.
alter table public.social_groups add column if not exists country text;
alter table public.social_groups add column if not exists ads text not null default 'ok';
alter table public.social_groups add column if not exists owner_ok boolean not null default false;
alter table public.social_groups add column if not exists no_link boolean not null default false;
alter table public.social_groups add column if not exists price_req boolean not null default false;
alter table public.social_groups add column if not exists min_days integer;
alter table public.social_groups add column if not exists section text;
alter table public.social_groups add column if not exists must_join boolean not null default false;
alter table public.social_groups add column if not exists risk text;
alter table public.social_groups add column if not exists admin_contact text;
alter table public.social_groups add column if not exists rules_at timestamptz;
alter table public.social_groups drop constraint if exists social_groups_ads_check;
alter table public.social_groups add constraint social_groups_ads_check check (ads in ('ok','admin','paid','reply','no'));
alter table public.social_groups drop constraint if exists social_groups_risk_check;
alter table public.social_groups add constraint social_groups_risk_check check (risk is null or risk in ('low','mid','high'));
alter table public.social_groups drop constraint if exists social_groups_country_check;
alter table public.social_groups add constraint social_groups_country_check check (country is null or country ~ '^[A-Z]{2,3}$');
alter table public.social_groups drop constraint if exists social_groups_min_days_check;
alter table public.social_groups add constraint social_groups_min_days_check check (min_days is null or min_days between 1 and 365);

-- A post can be rejected by the group admin (or the user removed / banned): the group then is not offered again for that listing.
alter table public.social_posts drop constraint if exists social_posts_status_check;
alter table public.social_posts add constraint social_posts_status_check check (status in ('opened','pending','posted','rejected'));

-- Where a visitor of a live link came from (?src=g-<group> for posts in groups, 'portal').
alter table public.property_views add column if not exists src text;
create index if not exists property_views_src_idx on public.property_views(owner_id, src) where src is not null;

-- German description for posts in German groups and the German live link.
alter table public.properties add column if not exists desc_de text;

-- How many different users had a post rejected in a group in the last 90 days (everyone sees the warning).
create or replace function public.group_rejects() returns table (group_id uuid, n integer)
language sql stable security definer set search_path = public as $$
  select group_id, count(distinct owner_id)::int from public.social_posts
   where status = 'rejected' and posted_at > now() - interval '90 days' group by group_id $$;
revoke all on function public.group_rejects() from public, anon;
grant execute on function public.group_rejects() to authenticated;

-- 42 groups checked by hand on 2026-12-18 (rules on the groups' "About" pages).
create temporary table g081 (url text, name text, network text, lang text, members int, area text, city text, deal text, country text, ads text,
  owner_ok boolean, no_link boolean, price_req boolean, min_days int, section text, must_join boolean, risk text, who text, enabled boolean, alive boolean, admin_contact text, rules text);
insert into g081 values
('facebook.com/groups/bulgarienkleinanzeigen','Auswandern nach Bulgarien – Info & Kleinanzeigen','fb','DE',15500,'Вся България',null,'sr','DE','ok',false,false,false,null,'Kaufen & Verkaufen',false,'mid','all',true,true,null,'Имоти само през раздела „Kaufen & Verkaufen“ (карта за продажба), обикновен пост няма да бъде одобрен. Без линкове към Telegram и към други групи и страници. На немски.'),
('facebook.com/groups/588096501254866','Deutsche in Varna','fb','DE, EN',3400,'Варна и областта','Варна','sr','DE','ok',false,false,false,null,null,true,'low','all',true,true,null,'Обяви за жилища са изрично разрешени. Само на немски или английски, постове на български се трият. Трябва да сте член.'),
('facebook.com/groups/893607994752025','Deutsche in Sveti Vlas','fb','DE',4400,'Бургас и областта','Свети Влас','sr','DE','ok',false,false,false,null,null,false,'mid','all',true,true,null,'Няма писани правила, агенции публикуват всеки ден. Един от админите е агенция.'),
('facebook.com/groups/267004650972774','Bulgarien Nessebar Byala Sweti Vlas wohnen auswandern','fb','DE',1300,'Бургас и областта',null,'sr','DE','ok',false,false,false,7,null,false,'low','all',true,true,null,'Фирми могат да публикуват. При повторен спам всички постове на автора минават предварителна проверка.'),
('facebook.com/groups/immobillien.bulgarien','Bulgarien Immobilien','fb','DE',2000,'Вся България',null,'sr','DE','ok',false,false,false,null,null,true,'low','all',true,true,null,'Група за брокери, строители и частни лица (води я агенция). Трябва да сте член.'),
('facebook.com/groups/bulgarien.forum.net','Bulgarien-Forum','fb','DE',9000,'Вся България',null,'sr','DE','ok',false,false,false,7,null,false,'mid','all',true,true,null,'Правилата не са публични, обяви за продажба има в групата.'),
('facebook.com/groups/bulgarienauswandern','Deutsche Auswanderer nach BULGARIEN','fb','DE',632,'Вся България',null,'sr','DE','ok',false,false,false,7,null,false,'low','all',true,true,null,'Няма правила. Малка, но жива група.'),
('facebook.com/groups/473065867626297','Bulgarien, Auswandern, Immobilien, Unternehmer','fb','DE',3000,'Вся България',null,'sr','DE','admin',false,false,false,null,null,false,'high','all',true,true,null,'„Werbung nur nach Absprache“: реклама само след уговорка с админа.'),
('facebook.com/groups/372292381230532','Bulgarien Auswandern – Info’s, Kontakte, Freundschaften','fb','DE',7000,'Вся България',null,'sr','DE','admin',false,false,false,null,null,true,'high','all',true,true,null,'Целта на групата е безкористна помощ. Първо питайте админа.'),
('facebook.com/groups/367036202711541','Bulgarien, meine neue Heimat!','fb','DE',1400,'Вся България',null,'sr','DE','admin',false,false,false,null,null,true,'high','all',true,true,null,'Всяка реклама, частна или търговска, само след одобрение от админа.'),
('facebook.com/groups/deutscheinburgas','deutsche in Burgas','fb','DE',2200,'Бургас и областта','Бургас','sr','DE','no',false,false,false,null,null,false,'high','all',false,true,null,'Правило 3: без оферти за имоти и брокерски услуги, нарушителят се изключва.'),
('facebook.com/groups/inovidacommunity','Inovida – deutsche Community in Bulgarien','fb','DE',491,'Вся България',null,'sr','DE','no',false,false,false,null,null,false,'high','all',false,true,null,'„Рекламирайте в други групи“.'),
('facebook.com/groups/250087308844555','Bulgarien – Auswandern ins Sonnenglueck.de','fb','DE',300,'Вся България',null,'sr','DE','no',false,false,false,null,null,false,'high','all',false,false,null,'Мъртва група.'),
('facebook.com/groups/1633799143488155','AUSWANDERN NACH BULGARIEN – Leben, Arbeiten & Entdecken','fb','DE',471,'Вся България',null,'sr','DE','no',false,false,false,null,null,false,'high','all',false,false,null,'Почти мъртва група.'),
('facebook.com/groups/bulgarianrealestate','Bulgarian Real Estate (Sales and Rent)','fb','EN',60800,'Вся България',null,'sr','INT','ok',false,false,true,null,null,false,'low','all',true,true,null,'Агентите са добре дошли. До 20 активни обяви на човек. Линкове към сайтове може. Нужни: цена, място, снимки, площ. Без дубли: обновете стария пост.'),
('facebook.com/groups/Houses4saleinBulgaria','Houses & Apartments 4 Sale in Bulgaria','fb','EN',97000,'Вся България',null,'s','INT','ok',false,true,true,30,null,false,'mid','all',true,true,null,'Само продажба. Цена в евро с цифри, без „по запитване“ и без цена на м². Снимки отвън и отвътре. Без линкове. Една обява на агент, напишете „agent“ или „owner“. Без строящи се, нужен Акт 14/15/16. Всички постове минават модерация. Само английски.'),
('facebook.com/groups/2185630708378036','Foreigners in Bulgaria – Sell, Buy, Rent','fb','EN',34200,'Вся България',null,'sr','INT','ok',false,false,false,7,null,false,'low','all',true,true,null,'Няма публикувани правила, агенции публикуват всеки ден.'),
('facebook.com/groups/1222258117887014','Expats in Bourgas region, Bulgaria','fb','EN',4500,'Бургас и областта',null,'sr','INT','ok',false,false,false,7,null,false,'low','all',true,true,null,'Няма правила, обяви за продажба има.'),
('facebook.com/groups/ruralbulgaraliving','Rural Bulgaria Living','fb','EN',40800,'Вся България',null,'sr','INT','admin',false,false,false,null,null,false,'high','all',true,true,null,'Без спам, самореклама и търговски линкове без одобрение на админа. Тема: къщи на село.'),
('facebook.com/groups/choosebulgaria','Choose Bulgaria: Relocation – Balchik, Dobrich, Varna','fb','EN',22300,'Варна и областта','Варна','sr','INT','admin',false,false,false,null,null,false,'high','all',true,true,null,'Реклама само след одобрение от админа. Групата е свързана с агенция.'),
('facebook.com/groups/268289253891268','Expats and Bulgarians in Burgas','fb','EN',6700,'Бургас и областта','Бургас','sr','INT','reply',false,false,false,null,null,false,'high','all',true,true,null,'Всички постове минават модерация. Реклама само като отговор на въпрос на член и с одобрение на админа. Само английски.'),
('facebook.com/groups/1979771635623996','Foreigners, expats in Burgas & Friends','fb','EN',10700,'Бургас и областта','Бургас','sr','INT','no',false,false,false,null,null,false,'high','all',false,true,null,'„No promotions or spam“.'),
('facebook.com/groups/SunnyBeach2017OfficialGroup','Sunny Beach Bulgaria Official Group','fb','EN',170600,'Бургас и областта','Слънчев бряг','sr','INT','ok',true,false,false,7,null,false,'mid','owners',true,true,null,'Реклама от бизнес е забранена, само от лични профили: за собственици, не за брокери.'),
('facebook.com/groups/BulgariaPropertySellBuy','Bulgaria Property, Find Buy and Sell','fb','EN',124,'Вся България',null,'sr','INT','no',false,false,false,null,null,false,'high','all',false,false,null,'Мъртва група, публикуване само платено.'),
('facebook.com/groups/RussianSpeakingBulgaria','Русскоговорящая Болгария','fb','RU',55000,'Вся България',null,'sr','INT','ok',false,false,false,7,null,false,'low','all',true,true,null,'Само на руски. Град или регион в началото на поста. Не повтаряйте обявата няколко пъти подред. Санкции: предупреждение, 7 дни без писане, изключване.'),
('facebook.com/groups/kvartiry.bolgarii','Недвижимость Болгария','fb','RU',8300,'Вся България',null,'sr','INT','ok',false,false,false,7,null,false,'low','all',true,true,null,'Няма правила, групата е само обяви, постът бързо потъва.'),
('facebook.com/groups/3320718678204678','Украинцы в Болгарии. Бесплатные объявления','fb','RU',23900,'Вся България',null,'sr','INT','ok',false,false,false,7,null,false,'low','all',true,true,null,'Няма правила, агенции публикуват всеки ден. Повече наематели.'),
('facebook.com/groups/bulgariarealty','Болгария жильё у моря без посредников','fb','RU',81000,'Вся България',null,'sr','INT','paid',true,true,false,7,null,false,'high','all',true,true,null,'Частни лица до 4 поста на месец безплатно. Професионалистите плащат „вноска“ на админа. Без линкове към сайтове, Telegram и групи, без репостове.'),
('facebook.com/groups/408121866044797','Недвижимость в Болгарии от собственников!','fb','RU',49200,'Вся България',null,'sr','INT','admin',true,false,false,7,null,false,'mid','all',true,true,null,'По правилата „саморекламата е забранена“, но групата е пълна с обяви на агенции. Брокер: първо питайте админа.'),
('facebook.com/groups/burgas.ru','Русскоговорящий Бургас','fb','RU',33800,'Бургас и областта','Бургас','sr','INT','admin',false,false,false,null,null,false,'high','all',true,true,null,'Реклама само с разрешение на админа. Ежедневна реклама само платено. Повторенията се трият без обяснение.'),
('facebook.com/groups/920174052107270','Русскоговорящие пенсионеры в Болгарии','fb','RU',16600,'Вся България',null,'sr','INT','no',false,false,false,null,null,false,'high','all',false,false,null,'Почти мъртва. Линкове и имейли се трият автоматично.'),
('facebook.com/groups/1902667009950286','РУССКИЕ живущие в БОЛГАРИИ','fb','RU',4500,'Вся България',null,'sr','INT','no',false,false,false,null,null,false,'high','all',false,false,null,'Мъртва група.'),
('facebook.com/groups/1467296251234205','Русские в Бургасе','fb','RU',5,'Бургас и областта','Бургас','sr','INT','no',false,false,false,null,null,false,'high','all',false,false,null,'Празна група.'),
('facebook.com/groups/610800747174137','Русскоязычные объявления в Берлине/Германии','fb','RU',27900,'Вся България',null,'sr','DE','ok',false,false,false,7,null,false,'low','all',true,true,null,'Само общи правила за учтивост. Обяви за имоти в чужбина вече има.'),
('facebook.com/groups/384975376847713','Объявления по всей Германии','fb','RU',37600,'Вся България',null,'sr','DE','ok',false,false,false,7,null,false,'low','all',true,true,null,'Няма правила.'),
('facebook.com/groups/zarubeg','Недвижимость за рубежом','fb','RU',1600,'Вся България',null,'sr','DE','ok',false,false,false,7,null,false,'low','all',true,true,null,'Само директно публикуване на имоти.'),
('facebook.com/groups/978342560152057','Русская Германия','fb','RU',2000,'Вся България',null,'sr','DE','ok',false,false,false,7,null,false,'low','all',true,true,null,'Няма правила, малка група.'),
('facebook.com/groups/297907397273453','Русские в Германии !','fb','RU',93400,'Вся България',null,'sr','DE','paid',false,false,false,null,null,false,'high','all',true,true,'Nikolay Komarov','Всяка реклама само платено. Пишете на админа. Модераторите отхвърлят без обяснение, за нарушения: без писане и бан.'),
('facebook.com/groups/285130706316971','Кёльн и Германия. Русские в Германии','fb','RU',7300,'Вся България',null,'sr','DE','admin',false,false,false,null,null,false,'mid','all',true,true,null,'Телефони само немски +49. Без линкове към други FB групи. Тема на групата: имоти в Германия.'),
('t.me/Real_estate_BG','Недвижимость Болгарии (@Real_estate_BG)','tg','RU',2970,'Вся България',null,'sr','INT','admin',false,false,false,null,null,false,'mid','all',true,true,'@MihaylovRA','Реклама през @MihaylovRA.'),
('t.me/bulgaria_real_estates','Болгария: Недвижимость Аренда Продажа','tg','RU',494,'Вся България',null,'sr','INT','ok',false,false,false,7,null,false,'low','all',true,true,null,'Малък канал-чат.'),
('t.me/Bulgaria_Sea_Property_chat','ЧАТ: Болгария жильё у моря','tg','RU',57,'Вся България',null,'sr','INT','ok',false,false,false,7,null,false,'low','all',true,true,null,'Чат към групата с 81 000 участници. Засега без ограничение на броя постове.');
update public.social_groups s set name = coalesce(s.name, g.name), lang = g.lang, members = g.members, deal = g.deal, country = g.country, ads = g.ads, owner_ok = g.owner_ok,
  no_link = g.no_link, price_req = g.price_req, min_days = g.min_days, section = g.section, must_join = g.must_join, risk = g.risk, who = g.who,
  enabled = case when g.ads = 'no' or not g.alive then false else s.enabled end, alive = g.alive, admin_contact = g.admin_contact, rules = g.rules,
  rules_at = '2026-12-18', checked_at = now(), updated_at = now()
  from g081 g where lower(public.group_url_norm(s.url)) = lower(g.url);
insert into public.social_groups (network, name, url, area, city, deal, lang, members, rules, enabled, alive, source, who, country, ads, owner_ok, no_link, price_req, min_days, section, must_join, risk, admin_contact, rules_at, checked_at)
select g.network, g.name, g.url, g.area, g.city, g.deal, g.lang, g.members, g.rules, g.enabled, g.alive, 'manual', g.who, g.country, g.ads, g.owner_ok, g.no_link, g.price_req, g.min_days, g.section, g.must_join, g.risk, g.admin_contact, '2026-12-18', now()
  from g081 g where not exists (select 1 from public.social_groups s where lower(public.group_url_norm(s.url)) = lower(g.url));
-- The same groups waiting as AI or user candidates are now in the catalog.
update public.social_group_candidates c set status = 'approved' from g081 g where c.status = 'new' and lower(public.group_url_norm(c.url)) = lower(g.url);

select country, ads, count(*) filter (where enabled) as shown, count(*) as total from public.social_groups where country is not null group by 1, 2 order by 1, 2;
drop table if exists g081;
