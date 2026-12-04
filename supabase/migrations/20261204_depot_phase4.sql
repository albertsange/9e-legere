-- Depot, phase 4: online orders. A buyer (approved member) sends a request to one depot; a manager of that depot
-- accepts it (which issues the document through depot_issue and takes the units out of stock) or rejects it.
-- Pending requests expire after 7 days. Stock is not reserved while a request is pending.

create table if not exists public.depot_orders (
  id uuid primary key default gen_random_uuid(),
  number text not null,
  buyer_id uuid references public.profiles(id) on delete set null,
  buyer jsonb not null default '{}'::jsonb,
  depot_id text references public.depots(id) on delete set null,
  depot_name text not null default '',
  lines jsonb not null default '[]'::jsonb,
  pref_delivery text not null default 'hand' check (pref_delivery in ('hand', 'ship')),
  address text not null default '',
  note text not null default '',
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected', 'cancelled', 'expired')),
  reply text not null default '',
  seller_id uuid references public.profiles(id) on delete set null,
  doc_id uuid references public.depot_docs(id) on delete set null,
  lang text not null default 'en',
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  expires_at timestamptz not null default now() + interval '7 days'
);
create index if not exists depot_orders_buyer on public.depot_orders(buyer_id, created_at desc);
create index if not exists depot_orders_depot on public.depot_orders(depot_id, status);
alter table public.depot_orders enable row level security;
grant select on public.depot_orders to authenticated;
create policy "depot_orders: parties read" on public.depot_orders for select to authenticated
  using (buyer_id = auth.uid() or public.is_admin() or public.is_keeper(depot_id));

-- pending requests past their date become expired (called before the lists are read)
create or replace function public.depot_orders_expire() returns int
language sql security definer set search_path = public as $$
  with x as (update public.depot_orders set status = 'expired', decided_at = now()
             where status = 'pending' and expires_at < now() returning 1)
  select count(*)::int from x;
$$;

-- the buyer sends one request per depot: p = {depot_id, lines:[{item_id, qty}], pref_delivery, address, note, lang, names:{item_id: name}}
create or replace function public.depot_order_create(p jsonb) returns public.depot_orders
language plpgsql security definer set search_path = public as $$
declare
  d text := p->>'depot_id';
  r public.depot_orders;
  pr public.profiles;
  ln jsonb;
  it public.depot_items;
  q int;
  lines jsonb := '[]'::jsonb;
begin
  if auth.uid() is null or not public.is_member() then raise exception 'NOT_ALLOWED'; end if;
  if not exists (select 1 from public.depots where id = d) then raise exception 'NO_DEPOT'; end if;
  for ln in select * from jsonb_array_elements(coalesce(p->'lines', '[]'::jsonb)) loop
    q := greatest(coalesce(nullif(ln->>'qty', '')::int, 0), 0);
    if q = 0 then continue; end if;
    select * into it from public.depot_items where id = ln->>'item_id';
    if not found or not exists (select 1 from public.depot_stock s where s.item_id = it.id and s.depot_id = d) then continue; end if;
    lines := lines || jsonb_build_object('item_id', it.id, 'desc',
      coalesce(nullif(p->'names'->>it.id, ''), it.name->>coalesce(p->>'lang', 'en'), it.name->>'en', it.name->>'ca', it.id),
      'qty', q, 'price', coalesce(it.price, 0));
  end loop;
  if jsonb_array_length(lines) = 0 then raise exception 'NO_LINES'; end if;
  select * into pr from public.profiles where id = auth.uid();
  r.id := gen_random_uuid();
  r.number := 'P-' || to_char(now(), 'YYMMDD') || '-' || upper(substr(replace(r.id::text, '-', ''), 1, 5));
  r.buyer_id := auth.uid();
  r.buyer := jsonb_build_object('name', trim(coalesce(pr.first_name, '') || ' ' || coalesce(pr.last_name, '')), 'nom_guerre', coalesce(pr.nom_guerre, ''),
                                'email', coalesce(pr.email, (select email from auth.users where id = auth.uid())), 'address', coalesce(p->>'address', ''));
  r.depot_id := d;
  r.depot_name := (select name from public.depots where id = d);
  r.lines := lines;
  r.pref_delivery := case when p->>'pref_delivery' = 'ship' then 'ship' else 'hand' end;
  r.address := coalesce(p->>'address', '');
  r.note := coalesce(p->>'note', '');
  r.status := 'pending'; r.reply := '';
  r.lang := coalesce(nullif(p->>'lang', ''), 'en');
  r.created_at := now(); r.expires_at := now() + interval '7 days';
  insert into public.depot_orders values (r.*);
  return r;
end $$;

create or replace function public.depot_order_cancel(oid uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.depot_orders set status = 'cancelled', decided_at = now()
  where id = oid and buyer_id = auth.uid() and status = 'pending';
  if not found then raise exception 'NOT_PENDING'; end if;
end $$;

-- a manager decides: p = {accept, reply, delivery, event, shipping, discount, note, lines:[{item_id, desc, qty, price}], take_stock}
create or replace function public.depot_order_decide(oid uuid, p jsonb) returns public.depot_orders
language plpgsql security definer set search_path = public as $$
declare
  o public.depot_orders;
  doc public.depot_docs;
begin
  select * into o from public.depot_orders where id = oid for update;
  if not found then raise exception 'NO_ORDER'; end if;
  if not (public.is_admin() or public.is_keeper(o.depot_id)) then raise exception 'NOT_ALLOWED'; end if;
  if o.status <> 'pending' then raise exception 'NOT_PENDING'; end if;
  if o.expires_at < now() then
    update public.depot_orders set status = 'expired', decided_at = now() where id = oid;
    raise exception 'EXPIRED';
  end if;
  if coalesce((p->>'accept')::boolean, false) then
    doc := public.depot_issue(jsonb_build_object(
      'depot_id', o.depot_id, 'buyer_id', o.buyer_id,
      'buyer', o.buyer || jsonb_build_object('address', coalesce(nullif(o.address, ''), o.buyer->>'address', '')),
      'lines', coalesce(p->'lines', o.lines), 'delivery', coalesce(p->>'delivery', o.pref_delivery), 'event', coalesce(p->>'event', ''),
      'shipping', coalesce(p->>'shipping', '0'), 'discount', coalesce(p->>'discount', '0'), 'note', coalesce(p->>'note', ''),
      'take_stock', coalesce((p->>'take_stock')::boolean, true), 'lang', o.lang));
    update public.depot_docs set source = 'order' where id = doc.id;
    update public.depot_orders set status = 'accepted', seller_id = auth.uid(), doc_id = doc.id, reply = coalesce(p->>'reply', ''), decided_at = now()
    where id = oid returning * into o;
  else
    update public.depot_orders set status = 'rejected', seller_id = auth.uid(), reply = coalesce(p->>'reply', ''), decided_at = now()
    where id = oid returning * into o;
  end if;
  return o;
end $$;

revoke all on function public.depot_orders_expire() from public, anon;
revoke all on function public.depot_order_create(jsonb) from public, anon;
revoke all on function public.depot_order_cancel(uuid) from public, anon;
revoke all on function public.depot_order_decide(uuid, jsonb) from public, anon;
grant execute on function public.depot_orders_expire() to authenticated;
grant execute on function public.depot_order_create(jsonb) to authenticated;
grant execute on function public.depot_order_cancel(uuid) to authenticated;
grant execute on function public.depot_order_decide(uuid, jsonb) to authenticated;

select 'ok' as depot_phase4;
