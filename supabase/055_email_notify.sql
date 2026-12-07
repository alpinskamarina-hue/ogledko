-- Огледко, настройки етап 5 (2026-12-07): известия по имейл (Brevo API, секрет BREVO_API_KEY).
-- email_on — общ ключ за канала; notify_email — {събитие: true}. По подразбиране по имейл идва само входът от ново устройство.
alter table public.secretary_settings add column if not exists email_on boolean not null default true;
alter table public.secretary_settings add column if not exists notify_email jsonb not null default '{}'::jsonb;
