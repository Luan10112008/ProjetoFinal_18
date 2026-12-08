-- UrbanCheck: execute in the SQL Editor of your own Supabase project.
-- Substitute the table and bucket names if your individual assignment differs.
begin;

create table if not exists public.ocorrencias (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  protocol bigint generated always as identity unique,
  title text not null check (char_length(trim(title)) between 3 and 90),
  description text not null check (char_length(trim(description)) between 10 and 2000),
  category text not null check (category in ('Infraestrutura', 'Iluminação', 'Limpeza urbana', 'Arborização', 'Mobilidade', 'Outros')),
  status text not null default 'open' check (status in ('open', 'review', 'resolved')),
  address text not null check (char_length(trim(address)) between 3 and 160),
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  photo_url text not null check (photo_url like 'https://%'),
  photo_path text not null check (split_part(photo_path, '/', 1) = user_id::text),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists ocorrencias_user_created on public.ocorrencias(user_id, created_at desc);
alter table public.ocorrencias enable row level security;
revoke all on public.ocorrencias from anon, public, authenticated;
grant select, delete on public.ocorrencias to authenticated;
grant insert (user_id, title, description, category, status, address, latitude, longitude, photo_url, photo_path) on public.ocorrencias to authenticated;
grant update (user_id, title, description, category, status, address, latitude, longitude, photo_url, photo_path) on public.ocorrencias to authenticated;
grant usage, select on sequence public.ocorrencias_protocol_seq to authenticated;

drop policy if exists "urbancheck_read_own" on public.ocorrencias;
create policy "urbancheck_read_own" on public.ocorrencias for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "urbancheck_create_own" on public.ocorrencias;
create policy "urbancheck_create_own" on public.ocorrencias for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "urbancheck_update_own" on public.ocorrencias;
create policy "urbancheck_update_own" on public.ocorrencias for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "urbancheck_delete_own" on public.ocorrencias;
create policy "urbancheck_delete_own" on public.ocorrencias for delete to authenticated using (user_id = (select auth.uid()));

create or replace function public.urbancheck_touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end;
$$;
drop trigger if exists urbancheck_updated_at on public.ocorrencias;
create trigger urbancheck_updated_at before update on public.ocorrencias for each row execute function public.urbancheck_touch_updated_at();

-- Public image URLs are required by the assignment. Writes stay owner-only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ocorrencias-fotos', 'ocorrencias-fotos', true, 5242880, array['image/jpeg'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "urbancheck_photo_read" on storage.objects;
create policy "urbancheck_photo_read" on storage.objects for select to authenticated
using (bucket_id = 'ocorrencias-fotos' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "urbancheck_photo_create" on storage.objects;
create policy "urbancheck_photo_create" on storage.objects for insert to authenticated
with check (bucket_id = 'ocorrencias-fotos' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "urbancheck_photo_update" on storage.objects;
create policy "urbancheck_photo_update" on storage.objects for update to authenticated
using (bucket_id = 'ocorrencias-fotos' and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id = 'ocorrencias-fotos' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "urbancheck_photo_delete" on storage.objects;
create policy "urbancheck_photo_delete" on storage.objects for delete to authenticated
using (bucket_id = 'ocorrencias-fotos' and (storage.foldername(name))[1] = (select auth.uid())::text);

commit;