-- Depot, phase 1: depots, depot keepers, products and stock in their own tables.
-- Keepers (depot managers) are a separate assignment, compatible with any site role.
-- Anyone may read the catalogue; administrators manage depots and keepers;
-- keepers manage the products and the stock of their own depots.

create table if not exists public.depots (
  id text primary key,
  name text not null default '',
  place jsonb not null default '{}'::jsonb,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.depot_keepers (
  depot_id text not null references public.depots(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (depot_id, profile_id)
);

create table if not exists public.depot_items (
  id text primary key,
  name jsonb not null default '{}'::jsonb,
  price numeric(10,2),
  descr jsonb not null default '{}'::jsonb,
  photos jsonb not null default '[]'::jsonb,
  page text,
  ver text not null default '',
  sort int not null default 0,
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.depot_stock (
  item_id text not null references public.depot_items(id) on delete cascade,
  depot_id text not null references public.depots(id) on delete cascade,
  qty int check (qty is null or qty >= 0),
  updated_at timestamptz not null default now(),
  primary key (item_id, depot_id)
);
create index if not exists depot_stock_depot on public.depot_stock(depot_id);
create index if not exists depot_keepers_profile on public.depot_keepers(profile_id);

create or replace function public.is_keeper(d text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_member() and exists (select 1 from public.depot_keepers k where k.depot_id = d and k.profile_id = auth.uid());
$$;
create or replace function public.is_any_keeper() returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_member() and exists (select 1 from public.depot_keepers k where k.profile_id = auth.uid());
$$;
-- a product may be edited by administrators, by the keepers of a depot that holds it, and by its creator while they are a keeper
create or replace function public.can_edit_depot_item(i text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin()
    or exists (select 1 from public.depot_stock s join public.depot_keepers k on k.depot_id = s.depot_id
               where s.item_id = i and k.profile_id = auth.uid() and public.is_member())
    or (public.is_any_keeper() and exists (select 1 from public.depot_items it where it.id = i and it.created_by = auth.uid()));
$$;
-- used by the translate Edge Function: administrators and keepers may translate their edits
create or replace function public.can_translate() returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() or public.is_any_keeper();
$$;
revoke all on function public.is_keeper(text) from public;
revoke all on function public.is_any_keeper() from public;
revoke all on function public.can_edit_depot_item(text) from public;
revoke all on function public.can_translate() from public;
grant execute on function public.is_keeper(text) to anon, authenticated;
grant execute on function public.is_any_keeper() to anon, authenticated;
grant execute on function public.can_edit_depot_item(text) to anon, authenticated;
grant execute on function public.can_translate() to anon, authenticated;

create or replace function public.depot_items_touch() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
create trigger depot_items_touch before update on public.depot_items for each row execute function public.depot_items_touch();
create trigger depot_stock_touch before update on public.depot_stock for each row execute function public.depot_items_touch();

alter table public.depots enable row level security;
alter table public.depot_keepers enable row level security;
alter table public.depot_items enable row level security;
alter table public.depot_stock enable row level security;
grant select on public.depots, public.depot_items, public.depot_stock to anon, authenticated;
grant select on public.depot_keepers to authenticated;
grant insert, update, delete on public.depots, public.depot_keepers, public.depot_items, public.depot_stock to authenticated;

create policy "depots: read all" on public.depots for select to anon, authenticated using (true);
create policy "depots: admin write" on public.depots for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "depot_keepers: members read" on public.depot_keepers for select to authenticated using (public.is_member());
create policy "depot_keepers: admin write" on public.depot_keepers for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "depot_items: read all" on public.depot_items for select to anon, authenticated using (true);
create policy "depot_items: keeper insert" on public.depot_items for insert to authenticated with check (public.is_admin() or public.is_any_keeper());
create policy "depot_items: editor update" on public.depot_items for update to authenticated using (public.can_edit_depot_item(id)) with check (public.can_edit_depot_item(id));
create policy "depot_items: editor delete" on public.depot_items for delete to authenticated using (public.can_edit_depot_item(id));

create policy "depot_stock: read all" on public.depot_stock for select to anon, authenticated using (true);
create policy "depot_stock: keeper write" on public.depot_stock for all to authenticated
  using (public.is_admin() or public.is_keeper(depot_id)) with check (public.is_admin() or public.is_keeper(depot_id));

-- keepers may upload product photos into public-media/depot/
create policy "public-media: keeper insert depot" on storage.objects for insert to authenticated
  with check (bucket_id = 'public-media' and (storage.foldername(name))[1] = 'depot' and public.is_any_keeper());

-- move the existing catalogue out of site.depot (title and intro stay there)
insert into public.depots (id, name, place, sort)
select d->>'id', coalesce(d->>'name', ''), coalesce(d->'place', '{}'::jsonb), (o - 1)::int
from public.site s, jsonb_array_elements(coalesce(s.value->'depots', '[]'::jsonb)) with ordinality as x(d, o)
where s.key = 'depot' and d->>'id' is not null
on conflict (id) do nothing;

insert into public.depot_items (id, name, price, descr, photos, page, ver, sort, created_by)
select it->>'id', coalesce(it->'name', '{}'::jsonb),
       nullif(replace(coalesce(it->>'price', ''), ',', '.'), '')::numeric,
       coalesce(it->'desc', '{}'::jsonb), coalesce(it->'photos', '[]'::jsonb),
       nullif(it->>'page', ''), coalesce(it->>'ver', ''), (o - 1)::int, null
from public.site s, jsonb_array_elements(coalesce(s.value->'items', '[]'::jsonb)) with ordinality as x(it, o)
where s.key = 'depot' and it->>'id' is not null
on conflict (id) do nothing;

insert into public.depot_stock (item_id, depot_id, qty)
select it->>'id', st->>'depot', nullif(st->>'qty', '')::int
from public.site s, jsonb_array_elements(coalesce(s.value->'items', '[]'::jsonb)) it, jsonb_array_elements(coalesce(it->'stock', '[]'::jsonb)) st
where s.key = 'depot' and exists (select 1 from public.depots d where d.id = st->>'depot')
on conflict do nothing;

select (select count(*) from public.depots) as depots, (select count(*) from public.depot_items) as items, (select count(*) from public.depot_stock) as stock;
