-- Stap 2.5: privé-opslag voor de foto's van eigen gerechten.
-- Een bestand staat altijd onder <gezin_id>/ en is alleen voor leden van dat gezin.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gerechten', 'gerechten', false, 2097152, array['image/jpeg'])
on conflict (id) do nothing;

-- Eerste map van het pad = een gezin van de gebruiker. Vergelijkt als tekst, zodat een
-- vreemde bestandsnaam geen fout geeft maar gewoon geweigerd wordt.
create function public.is_eigen_gezinsmap(pad text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.gezinsleden
    where user_id = auth.uid() and gezin_id::text = split_part(pad, '/', 1)
  );
$$;

revoke execute on function public.is_eigen_gezinsmap(text) from public, anon;
grant execute on function public.is_eigen_gezinsmap(text) to authenticated;

create policy "gerechtfoto lezen" on storage.objects
  for select to authenticated using (bucket_id = 'gerechten' and public.is_eigen_gezinsmap(name));
create policy "gerechtfoto toevoegen" on storage.objects
  for insert to authenticated with check (bucket_id = 'gerechten' and public.is_eigen_gezinsmap(name));
create policy "gerechtfoto wissen" on storage.objects
  for delete to authenticated using (bucket_id = 'gerechten' and public.is_eigen_gezinsmap(name));
