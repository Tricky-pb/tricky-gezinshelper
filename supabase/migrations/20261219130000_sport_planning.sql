-- Stap 6.5: sport vooraf plannen voor een gezinslid, ook voor kinderen zonder account.
-- Zie docs/DATABASE.md en docs/APP.md (Sport en streak).

create table public.sport_planning (
  id uuid primary key default gen_random_uuid(),
  gezin_id uuid not null references public.gezinnen(id) on delete cascade,
  gezinslid_id uuid not null references public.gezinsleden(id) on delete cascade,
  sport_id uuid not null references public.sporten(id) on delete cascade,
  datum date not null,
  gewist boolean not null default false,
  created_at timestamptz not null default now(),
  unique (gezinslid_id, datum, sport_id)
);
create index sport_planning_gezin_datum_idx on public.sport_planning (gezin_id, datum) where not gewist;

comment on table public.sport_planning is 'Geplande sport. Of ze gedaan is, staat in sport_logs (zelfde gezinslid, sport en datum).';

-- Zelfde controle als bij sport_logs: gezinslid en sport horen bij het gezin.
create trigger sport_planning_bewaken before insert on public.sport_planning
  for each row execute function public.sport_log_bewaken();

alter table public.sport_planning enable row level security;
create policy "gezin leest" on public.sport_planning
  for select to authenticated using (public.is_gezinslid(gezin_id));
create policy "gezin voegt toe" on public.sport_planning
  for insert to authenticated with check (public.is_gezinslid(gezin_id));
create policy "gezin wijzigt" on public.sport_planning
  for update to authenticated using (public.is_gezinslid(gezin_id)) with check (public.is_gezinslid(gezin_id));
create policy "gezin wist" on public.sport_planning
  for delete to authenticated using (public.is_gezinslid(gezin_id));
revoke all on public.sport_planning from anon, authenticated;
grant select, delete on public.sport_planning to authenticated;
grant insert (gezin_id, gezinslid_id, sport_id, datum, gewist), update (gewist) on public.sport_planning to authenticated;

-- Sport plannen of terug weghalen, voor één of meer gezinsleden tegelijk.
create function public.sport_plannen(gezin uuid, gezinsleden uuid[], sport uuid, dag date, gepland boolean) returns void
language sql security invoker set search_path = public as $$
  insert into public.sport_planning (gezin_id, gezinslid_id, sport_id, datum, gewist)
  select gezin, l.id, sport, dag, not gepland from (select distinct unnest(gezinsleden) as id) l
  on conflict (gezinslid_id, datum, sport_id) do update set gewist = excluded.gewist;
$$;
revoke execute on function public.sport_plannen(uuid, uuid[], uuid, date, boolean) from public, anon;
grant execute on function public.sport_plannen(uuid, uuid[], uuid, date, boolean) to authenticated;

alter publication supabase_realtime add table public.sport_planning;
