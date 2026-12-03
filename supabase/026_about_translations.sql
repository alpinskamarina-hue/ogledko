-- "About me" in three languages: the broker writes it once, AI translates, the broker can correct.
-- {"src": original text, "bg": "...", "ru": "...", "en": "..."}; src tells whether the translation is still current.
alter table public.profiles add column if not exists about_tr jsonb;
alter table public.profiles drop constraint if exists profiles_about_tr_check;
alter table public.profiles add constraint profiles_about_tr_check check (
  about_tr is null or (jsonb_typeof(about_tr) = 'object' and length(about_tr::text) <= 6000));
grant update (about_tr) on public.profiles to authenticated;
