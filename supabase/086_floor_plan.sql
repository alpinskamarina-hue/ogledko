-- Примерна план-схема на имота (assets/floorplan.js рисува SVG сам, ИИ само подсказва).
-- floor_plan = { v:1, rooms:[{t:'livk'|'bed'|…, a:м², n?:име}], var:0..2, furn, area, dims, show, src:'auto'|'photos'|'plan', at }
alter table public.properties add column if not exists floor_plan jsonb;
