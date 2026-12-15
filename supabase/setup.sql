-- Speed Repas : à coller dans Supabase > SQL Editor > Run (une seule fois)

create table if not exists settings (
  key text primary key,
  value jsonb not null default '{}'
);

create table if not exists videos (
  id bigint generated always as identity primary key,
  created_at timestamptz default now(),
  url text not null,
  title text,
  dish text
);

create table if not exists dish_overrides (
  id text primary key,
  price integer,
  sold boolean not null default false,
  name text,
  hidden boolean not null default false,
  photo text
);

alter table settings enable row level security;
alter table videos enable row level security;
alter table dish_overrides enable row level security;

-- Tout le monde (les clients) peut lire
create policy "lecture publique settings" on settings for select using (true);
create policy "lecture publique videos" on videos for select using (true);
create policy "lecture publique plats" on dish_overrides for select using (true);

-- Seul l'admin connecté peut écrire
create policy "ecriture admin settings" on settings for all to authenticated using (true) with check (true);
create policy "ecriture admin videos" on videos for all to authenticated using (true) with check (true);
create policy "ecriture admin plats" on dish_overrides for all to authenticated using (true) with check (true);

-- Stockage des vidéos
insert into storage.buckets (id, name, public) values ('videos', 'videos', true), ('photos', 'photos', true)
on conflict (id) do nothing;

create policy "videos lecture" on storage.objects for select using (bucket_id = 'videos');
create policy "videos envoi admin" on storage.objects for insert to authenticated with check (bucket_id = 'videos');
create policy "videos suppression admin" on storage.objects for delete to authenticated using (bucket_id = 'videos');

create policy "photos lecture" on storage.objects for select using (bucket_id = 'photos');
create policy "photos envoi admin" on storage.objects for insert to authenticated with check (bucket_id = 'photos');
create policy "photos suppression admin" on storage.objects for delete to authenticated using (bucket_id = 'photos');
