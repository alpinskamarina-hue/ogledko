-- Sales approach for the secretary: plain answers or SPIN selling (Situation, Problem, Implication, Need-payoff).
alter table public.secretary_settings add column if not exists sales_model text not null default 'spin';
alter table public.secretary_settings drop constraint if exists secretary_settings_sales_check;
alter table public.secretary_settings add constraint secretary_settings_sales_check check (sales_model in ('none','spin'));
