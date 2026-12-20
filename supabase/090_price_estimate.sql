-- Оценка на цената за собственика (вкладка «Цена» в имота в Огледко Pro, assets/price-est.js).
-- price_est: аналозите, които брокерът е добавил сам (връзка или ръчно), кои са изключени, поправките и последният резултат.
-- {comps:[{id,src,url,price,area,floor,note,...}], on:{<id>:true|false}, adj:{<key>:{on,pct}}, res:{lo,hi,deal,ppm,n,conf}, at}
alter table public.properties add column if not exists price_est jsonb;
