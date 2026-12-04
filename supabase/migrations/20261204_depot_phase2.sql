-- Depot, phases 2 and 3: seller details (private), issued documents (order summaries and invoices) and manual sales.
-- Seller details are readable only by their owner and administrators. Each document keeps a copy of the seller's
-- details at the time it was issued, so a buyer sees the payment details only on the documents addressed to them.

create table if not exists public.depot_sellers (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  legal_name text not null default '',
  tax_id text not null default '',
  address text not null default '',
  email text not null default '',
  phone text not null default '',
  iban text not null default '',
  pay_methods text not null default '',
  invoices boolean not null default false,
  series text not null default '',
  vat_rate numeric(5,2) not null default 0 check (vat_rate >= 0 and vat_rate <= 100),
  footer text not null default '',
  updated_at timestamptz not null default now()
);
alter table public.depot_sellers enable row level security;
grant select, insert, update on public.depot_sellers to authenticated;
create policy "depot_sellers: own or admin read" on public.depot_sellers for select to authenticated
  using (profile_id = auth.uid() or public.is_admin());
create policy "depot_sellers: own write" on public.depot_sellers for insert to authenticated
  with check ((profile_id = auth.uid() and public.is_any_keeper()) or public.is_admin());
create policy "depot_sellers: own update" on public.depot_sellers for update to authenticated
  using (profile_id = auth.uid() or public.is_admin()) with check (profile_id = auth.uid() or public.is_admin());
create trigger depot_sellers_touch before update on public.depot_sellers for each row execute function public.depot_items_touch();

create table if not exists public.depot_docs (
  id uuid primary key default gen_random_uuid(),
  number text not null,
  kind text not null check (kind in ('summary', 'invoice')),
  year int not null,
  seq int not null,
  seller_id uuid references public.profiles(id) on delete set null,
  depot_id text references public.depots(id) on delete set null,
  depot_name text not null default '',
  seller jsonb not null default '{}'::jsonb,
  buyer_id uuid references public.profiles(id) on delete set null,
  buyer jsonb not null default '{}'::jsonb,
  lines jsonb not null default '[]'::jsonb,
  delivery text not null default 'hand' check (delivery in ('hand', 'ship')),
  event text not null default '',
  shipping numeric(10,2) not null default 0,
  discount numeric(10,2) not null default 0,
  vat_rate numeric(5,2) not null default 0,
  subtotal numeric(10,2) not null default 0,
  vat numeric(10,2) not null default 0,
  total numeric(10,2) not null default 0,
  note text not null default '',
  source text not null default 'manual' check (source in ('manual', 'order')),
  status text not null default 'issued' check (status in ('issued', 'paid', 'delivered', 'cancelled')),
  lang text not null default 'en',
  created_at timestamptz not null default now(),
  unique (seller_id, kind, year, seq)
);
create index if not exists depot_docs_seller on public.depot_docs(seller_id, created_at desc);
create index if not exists depot_docs_buyer on public.depot_docs(buyer_id);
alter table public.depot_docs enable row level security;
grant select on public.depot_docs to authenticated;
grant update (status) on public.depot_docs to authenticated;
create policy "depot_docs: parties read" on public.depot_docs for select to authenticated
  using (seller_id = auth.uid() or buyer_id = auth.uid() or public.is_admin() or public.is_keeper(depot_id));
create policy "depot_docs: seller status" on public.depot_docs for update to authenticated
  using (seller_id = auth.uid() or public.is_admin() or public.is_keeper(depot_id))
  with check (seller_id = auth.uid() or public.is_admin() or public.is_keeper(depot_id));

-- issues a document for a sale made by the caller from one of their depots: numbers it, totals it and takes the units out of stock
create or replace function public.depot_issue(p jsonb) returns public.depot_docs
language plpgsql security definer set search_path = public as $$
declare
  d text := p->>'depot_id';
  s public.depot_sellers;
  r public.depot_docs;
  yr int := extract(year from now())::int;
  k text;
  n int;
  sub numeric := 0;
  base numeric;
  ln jsonb;
  lines jsonb := '[]'::jsonb;
  q numeric;
  pr numeric;
  dname text;
begin
  if auth.uid() is null or not (public.is_admin() or public.is_keeper(d)) then raise exception 'NOT_ALLOWED'; end if;
  select * into s from public.depot_sellers where profile_id = auth.uid() for update;
  if not found or coalesce(trim(s.legal_name), '') = '' then raise exception 'SELLER_DETAILS_MISSING'; end if;
  if jsonb_array_length(coalesce(p->'lines', '[]'::jsonb)) = 0 then raise exception 'NO_LINES'; end if;
  for ln in select * from jsonb_array_elements(p->'lines') loop
    q := greatest(coalesce(nullif(ln->>'qty', '')::numeric, 0), 0);
    pr := greatest(coalesce(nullif(ln->>'price', '')::numeric, 0), 0);
    if q = 0 then continue; end if;
    lines := lines || jsonb_build_object('item_id', nullif(ln->>'item_id', ''), 'desc', coalesce(ln->>'desc', ''), 'qty', q, 'price', round(pr, 2));
    sub := sub + round(q * pr, 2);
  end loop;
  if jsonb_array_length(lines) = 0 then raise exception 'NO_LINES'; end if;
  k := case when s.invoices then 'invoice' else 'summary' end;
  select coalesce(max(seq), 0) + 1 into n from public.depot_docs where seller_id = auth.uid() and kind = k and year = yr;
  select name into dname from public.depots where id = d;
  r.id := gen_random_uuid();
  r.kind := k; r.year := yr; r.seq := n;
  r.number := case when k = 'invoice' then coalesce(nullif(trim(s.series), ''), 'F') || '-' || yr || '-' || lpad(n::text, 4, '0')
                   else 'C-' || yr || '-' || upper(substr(md5(auth.uid()::text), 1, 4)) || '-' || lpad(n::text, 4, '0') end;
  r.seller_id := auth.uid(); r.depot_id := d; r.depot_name := coalesce(dname, '');
  r.seller := jsonb_build_object('legal_name', s.legal_name, 'tax_id', s.tax_id, 'address', s.address, 'email', s.email, 'phone', s.phone,
                                 'iban', s.iban, 'pay_methods', s.pay_methods, 'footer', s.footer, 'invoices', s.invoices);
  r.buyer_id := nullif(p->>'buyer_id', '')::uuid;
  r.buyer := coalesce(p->'buyer', '{}'::jsonb);
  r.lines := lines;
  r.delivery := case when p->>'delivery' = 'ship' then 'ship' else 'hand' end;
  r.event := coalesce(p->>'event', '');
  r.shipping := case when r.delivery = 'ship' then round(greatest(coalesce(nullif(p->>'shipping', '')::numeric, 0), 0), 2) else 0 end;
  r.discount := round(least(greatest(coalesce(nullif(p->>'discount', '')::numeric, 0), 0), sub), 2);
  r.vat_rate := case when s.invoices then s.vat_rate else 0 end;
  r.subtotal := sub;
  base := sub - r.discount + r.shipping;
  r.vat := round(base * r.vat_rate / 100, 2);
  r.total := base + r.vat;
  r.note := coalesce(p->>'note', '');
  r.source := 'manual'; r.status := 'issued';
  r.lang := coalesce(nullif(p->>'lang', ''), 'en');
  r.created_at := now();
  insert into public.depot_docs values (r.*);
  if coalesce((p->>'take_stock')::boolean, true) then
    update public.depot_stock st set qty = greatest(st.qty - x.q, 0)
    from (select l->>'item_id' as item_id, sum((l->>'qty')::numeric)::int as q from jsonb_array_elements(lines) l where l->>'item_id' is not null group by 1) x
    where st.item_id = x.item_id and st.depot_id = d and st.qty is not null;
  end if;
  return r;
end $$;
revoke all on function public.depot_issue(jsonb) from public, anon;
grant execute on function public.depot_issue(jsonb) to authenticated;

select 'ok' as depot_phase2;
