-- Stap 6.12: een gezin kan elk gerecht verwijderen, ook een standaardgerecht. We verbergen het alleen voor dat
-- gezin: andere gezinnen houden het, een dag in het weekmenu blijft staan, en het is terug te zetten.
-- Zie docs/DATABASE.md.

alter table public.gerecht_voorkeuren add column verborgen boolean not null default false;

comment on column public.gerecht_voorkeuren.verborgen is 'Verwijderd door dit gezin: niet meer in het gerechtenboek, het zoeken en nieuwe weekmenu''s. Terug te zetten.';

grant insert (verborgen), update (verborgen) on public.gerecht_voorkeuren to authenticated;
