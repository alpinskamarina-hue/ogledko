-- 119: the agent's country (Veksa). Existing agents stay in Bulgaria. Texts, fees and map regions live in assets/og-country.js.
alter table public.profiles add column if not exists country text not null default 'BG';
alter table public.profiles drop constraint if exists profiles_country_chk;
alter table public.profiles add constraint profiles_country_chk check (country in ('BG','CY'));
-- Cyprus: registration and annual licence numbers must stand in every advertisement (Real Estate Agents Law 71(I)/2010).
alter table public.profiles add column if not exists license_no text check (license_no is null or length(license_no) <= 60);
grant insert (country, license_no), update (country, license_no) on public.profiles to authenticated;
