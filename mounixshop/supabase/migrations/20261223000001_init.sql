-- MounixShop initial schema: catalog, accounts, orders, wallet ledger,
-- payments, coupons, notifications, admin + sync logs. RLS everywhere.
create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null, full_name text,
  role text not null default 'customer' check (role in ('customer','admin')),
  suspended boolean not null default false,
  phone text, created_at timestamptz not null default now()
);
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null, name_ar text not null, name_en text not null,
  image text, sort int not null default 0, created_at timestamptz not null default now()
);
create table public.products (
  id uuid primary key default gen_random_uuid(),
  provider_id text not null, provider_product_id text not null,
  slug text not null, name_ar text not null, name_en text not null,
  description_ar text, description_en text, image text,
  category_slug text references public.categories(slug),
  type text not null check (type in ('code','account','gift_card','url')),
  provider_price_cents int not null check (provider_price_cents >= 0),
  price_cents int not null check (price_cents >= 0),
  compare_at_cents int, currency text not null default 'USD',
  min_qty int not null default 1, max_qty int not null default 100, pack_size int,
  available boolean not null default true, stock int, bonus_qty int not null default 0,
  delivery_method text not null default 'code' check (delivery_method in ('code','account','url','custom')),
  featured boolean not null default false, visible boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (provider_id, provider_product_id)
);
create index products_category_idx on public.products(category_slug) where visible;
create index products_price_idx on public.products(price_cents) where visible;
create index products_created_idx on public.products(created_at desc);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  public_id text unique not null,
  user_id uuid not null references public.profiles(id),
  status text not null default 'pending'
    check (status in ('pending','processing','delivered','failed','refunded')),
  total_cents int not null check (total_cents >= 0),
  discount_cents int not null default 0, currency text not null default 'USD',
  coupon_code text, provider_order_id text,
  request_id uuid not null, delivered_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (user_id, request_id)
);
create index orders_user_idx on public.orders(user_id, created_at desc);
create index orders_status_idx on public.orders(status, created_at desc);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id text not null, name_ar text not null, name_en text not null,
  quantity int not null check (quantity > 0), unit_price_cents int not null
);
create index order_items_order_idx on public.order_items(order_id);

-- Delivery secrets: AES-256-GCM ciphertext only, owner-restricted by RLS.
create table public.deliveries (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  type text not null check (type in ('code','account','url','custom')),
  label text, encrypted_value text not null,
  created_at timestamptz not null default now()
);
create index deliveries_order_idx on public.deliveries(order_id);

create table public.wallets (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  balance_cents int not null default 0 check (balance_cents >= 0),
  currency text not null default 'USD', updated_at timestamptz not null default now()
);
create table public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id),
  type text not null check (type in ('deposit','purchase','refund','adjustment')),
  amount_cents int not null, balance_after_cents int not null,
  reference text not null, note text,
  created_at timestamptz not null default now()
);
create index wallet_tx_user_idx on public.wallet_transactions(user_id, created_at desc);

create table public.payment_methods (
  id uuid primary key default gen_random_uuid(),
  name text not null, kind text not null check (kind in ('manual','gateway')),
  instructions text, active boolean not null default true, sort int not null default 0
);
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id),
  method text not null, amount_cents int not null check (amount_cents > 0),
  currency text not null default 'USD', proof_url text,
  status text not null default 'pending'
    check (status in ('pending','approved','rejected','paid','failed','cancelled')),
  gateway_event_id text unique,
  created_at timestamptz not null default now(), reviewed_at timestamptz, reviewed_by uuid
);
create index payments_user_idx on public.payments(user_id, created_at desc);
create index payments_status_idx on public.payments(status, created_at desc);

create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text unique not null, kind text not null check (kind in ('percent','fixed')),
  value int not null check (value > 0), min_order_cents int not null default 0,
  max_discount_cents int, product_id text,
  starts_at timestamptz not null default now(), ends_at timestamptz not null,
  usage_limit int, used_count int not null default 0,
  active boolean not null default true,
  source text not null default 'internal' check (source in ('internal','provider')),
  created_at timestamptz not null default now()
);
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null, title_ar text not null, title_en text not null,
  body_ar text not null, body_en text not null,
  read boolean not null default false, created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications(user_id, created_at desc);
create table public.admin_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references public.profiles(id),
  action text not null, detail jsonb, created_at timestamptz not null default now()
);
create table public.provider_sync_logs (
  id uuid primary key default gen_random_uuid(),
  provider_id text not null, products_count int not null default 0,
  status text not null, error text, created_at timestamptz not null default now()
);

-- Helpers -----------------------------------------------------------------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and not suspended);
$$;

-- Atomic wallet: lock row, check funds, update balance, append ledger.
create or replace function public.wallet_apply(
  p_user_id uuid, p_type text, p_amount_cents int, p_reference text, p_note text default null
) returns int language plpgsql security definer set search_path = public as $$
declare v_balance int;
begin
  insert into public.wallets(user_id) values (p_user_id) on conflict (user_id) do nothing;
  select balance_cents into v_balance from public.wallets where user_id = p_user_id for update;
  v_balance := v_balance + p_amount_cents;
  if v_balance < 0 then raise exception 'insufficient_balance'; end if;
  update public.wallets set balance_cents = v_balance, updated_at = now() where user_id = p_user_id;
  insert into public.wallet_transactions(user_id, type, amount_cents, balance_after_cents, reference, note)
  values (p_user_id, p_type, p_amount_cents, v_balance, p_reference, p_note);
  return v_balance;
end $$;
revoke all on function public.wallet_apply(uuid,text,int,text,text) from public, anon, authenticated;

-- Auto-create profile + wallet on signup.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name')
  on conflict (id) do nothing;
  insert into public.wallets(user_id) values (new.id) on conflict do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- RLS ----------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.deliveries enable row level security;
alter table public.wallets enable row level security;
alter table public.wallet_transactions enable row level security;
alter table public.payment_methods enable row level security;
alter table public.payments enable row level security;
alter table public.coupons enable row level security;
alter table public.notifications enable row level security;
alter table public.admin_logs enable row level security;
alter table public.provider_sync_logs enable row level security;

create policy "profiles self or admin" on public.profiles for select
  using (id = auth.uid() or public.is_admin());
create policy "profiles update self" on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid() and role = (select role from public.profiles where id = auth.uid()));
create policy "categories public read" on public.categories for select using (true);
create policy "categories admin write" on public.categories for all
  using (public.is_admin()) with check (public.is_admin());
create policy "products public read visible" on public.products for select
  using (visible or public.is_admin());
create policy "products admin write" on public.products for all
  using (public.is_admin()) with check (public.is_admin());
create policy "orders owner or admin" on public.orders for select
  using (user_id = auth.uid() or public.is_admin());
create policy "order items via order" on public.order_items for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())));
create policy "deliveries owner only" on public.deliveries for select using (
  exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));
create policy "wallets owner or admin" on public.wallets for select
  using (user_id = auth.uid() or public.is_admin());
create policy "wallet tx owner or admin" on public.wallet_transactions for select
  using (user_id = auth.uid() or public.is_admin());
create policy "payment methods public read" on public.payment_methods for select using (active or public.is_admin());
create policy "payments owner or admin" on public.payments for select
  using (user_id = auth.uid() or public.is_admin());
create policy "payments owner insert pending" on public.payments for insert
  with check (user_id = auth.uid() and status = 'pending');
create policy "coupons public read active" on public.coupons for select using (active or public.is_admin());
create policy "coupons admin write" on public.coupons for all
  using (public.is_admin()) with check (public.is_admin());
create policy "notifications owner" on public.notifications for select using (user_id = auth.uid());
create policy "notifications owner update" on public.notifications for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "admin logs admin only" on public.admin_logs for select using (public.is_admin());
create policy "sync logs admin only" on public.provider_sync_logs for select using (public.is_admin());

insert into public.payment_methods(name, kind, instructions, sort) values
  ('تحويل بنكي / Bank transfer', 'manual', 'حوّل المبلغ ثم ارفع إثبات الدفع من صفحة المحفظة.', 1),
  ('CCP / BaridiMob', 'manual', 'ادفع عبر CCP أو BaridiMob ثم ارفع الإثبات.', 2)
on conflict do nothing;
