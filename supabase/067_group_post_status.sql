-- 067: where a listing stands in each group: opened (link opened), pending (waiting for the group admin), posted.
-- posted_at = when the current status was set. Old rows are 'posted'.
alter table public.social_posts add column if not exists status text not null default 'posted';
alter table public.social_posts drop constraint if exists social_posts_status_check;
alter table public.social_posts add constraint social_posts_status_check check (status in ('opened','pending','posted'));
select status, count(*) from public.social_posts group by status;
