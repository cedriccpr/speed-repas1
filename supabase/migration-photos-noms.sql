-- Speed Repas : ajout du nom, du masquage et de la photo des plats.
-- À coller dans Supabase > SQL Editor > Run (une seule fois, après setup.sql).

alter table dish_overrides add column if not exists name text;
alter table dish_overrides add column if not exists hidden boolean not null default false;
alter table dish_overrides add column if not exists photo text;

-- Stockage des photos de plats
insert into storage.buckets (id, name, public) values ('photos', 'photos', true)
on conflict (id) do nothing;

create policy "photos lecture" on storage.objects for select using (bucket_id = 'photos');
create policy "photos envoi admin" on storage.objects for insert to authenticated with check (bucket_id = 'photos');
create policy "photos suppression admin" on storage.objects for delete to authenticated using (bucket_id = 'photos');
