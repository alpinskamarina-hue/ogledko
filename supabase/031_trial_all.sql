-- Every new account starts with 7 days of everything (plan 'sec' = all broker features, secretary on),
-- then the broker picks a plan. Without a paid plan after day 7 the account works as «Безплатен»
-- and the secretary pauses (same rule as before in the app and the telegram function).
-- The app inserts profiles with (id, full_name, agency, city, phone, lang), so the defaults apply.
alter table public.profiles alter column plan set default 'sec';
alter table public.profiles alter column trial_ends_at set default (now() + interval '7 days');
-- Accounts created before this change keep start_trial() (012) for their one-time 7 days.
