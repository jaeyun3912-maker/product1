-- 맞춤 가구 주문 플랫폼 MVP — docs/DB.md 기준
-- 테이블 5개 + RLS + 주문 상태 규칙 + Storage 버킷 2개

-- ============================================================
-- 0. 관리자 구분: auth app_metadata.role = 'admin' (DB.md 0절)
-- ============================================================
create or replace function public.is_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ============================================================
-- 1. 테이블 (DB.md 2절)
-- ============================================================
create table public.makers (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  maker_name  text not null,
  install_fee integer not null default 0 check (install_fee >= 0),
  is_verified boolean not null default false,
  verified_at date,
  created_at  timestamptz not null default now()
);
comment on table public.makers is '공방';

create table public.maker_photos (
  id         uuid primary key default gen_random_uuid(),
  maker_id   uuid not null references public.makers(id),
  kind       text not null check (kind in ('workshop', 'work')),
  path       text not null,
  created_at timestamptz not null default now()
);
comment on table public.maker_photos is '공방 사진 (작업장 / 제작 사례)';
create index maker_photos_maker_id_idx on public.maker_photos (maker_id);

create table public.prices (
  id           uuid primary key default gen_random_uuid(),
  maker_id     uuid not null references public.makers(id),
  item         text not null check (item in ('cabinet', 'desk', 'gap', 'shoe', 'shelf')),
  material     text not null check (material in ('lpm', 'ply', 'oak')),
  base_price   integer not null check (base_price >= 0),
  area_price   integer not null check (area_price >= 0),
  door_price   integer not null default 0 check (door_price >= 0),
  drawer_price integer not null default 0 check (drawer_price >= 0),
  max_width    integer not null check (max_width > 0),
  max_height   integer not null check (max_height > 0),
  max_depth    integer not null check (max_depth > 0),
  lead_days    integer not null check (lead_days > 0),
  updated_at   timestamptz not null default now(),
  unique (maker_id, item, material)
);
comment on table public.prices is '공방별 품목·소재 단가표';
create index prices_lookup_idx on public.prices (item, material);
create trigger prices_set_updated_at before update on public.prices
  for each row execute function public.set_updated_at();

create table public.orders (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users(id),
  maker_id        uuid not null references public.makers(id),
  item            text not null check (item in ('cabinet', 'desk', 'gap', 'shoe', 'shelf')),
  width           integer not null check (width > 0),
  height          integer not null check (height > 0),
  depth           integer not null check (depth > 0),
  material        text not null check (material in ('lpm', 'ply', 'oak')),
  door            text not null default 'open' check (door in ('open', 'door', 'door_drawer')),
  estimated_price integer not null check (estimated_price >= 0),
  contact_name    text not null,
  contact_phone   text not null,
  install_date    date not null,
  confirmed_price integer check (confirmed_price >= 0),
  status          text not null default 'requested'
                  check (status in ('requested', 'quoted', 'agreed', 'making', 'installed', 'canceled')),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
comment on table public.orders is '주문';
create index orders_user_id_idx on public.orders (user_id);
create index orders_maker_id_idx on public.orders (maker_id);

create table public.order_photos (
  id         uuid primary key default gen_random_uuid(),
  order_id   uuid not null references public.orders(id),
  path       text not null,
  created_at timestamptz not null default now()
);
comment on table public.order_photos is '주문 공간 사진';
create index order_photos_order_id_idx on public.order_photos (order_id);

-- ============================================================
-- 2. 주문 고치기 규칙 (DB.md 4-4절)
--    RLS는 "어떤 줄"만 막을 수 있어서, 열과 상태 순서는 트리거로 막는다.
-- ============================================================
create or replace function public.check_order_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- 사양·연락처·회원·공방·요청 시점 가격은 아무도 바꾸지 않는다.
  if (new.user_id, new.maker_id, new.item, new.width, new.height, new.depth,
      new.material, new.door, new.estimated_price, new.contact_name,
      new.contact_phone, new.install_date, new.created_at)
     is distinct from
     (old.user_id, old.maker_id, old.item, old.width, old.height, old.depth,
      old.material, old.door, old.estimated_price, old.contact_name,
      old.contact_phone, old.install_date, old.created_at) then
    raise exception '주문 내용은 바꿀 수 없어요.';
  end if;

  if public.is_admin() then
    -- 동의 이후에는 확정가를 바꿀 수 없다 (PRD F4).
    if old.status in ('agreed', 'making', 'installed', 'canceled')
       and new.confirmed_price is distinct from old.confirmed_price then
      raise exception '동의된 주문의 확정가는 바꿀 수 없어요.';
    end if;
    -- 상태 순서: requested → quoted / agreed → making → installed
    if new.status is distinct from old.status and not (
         (old.status = 'requested' and new.status = 'quoted' and new.confirmed_price is not null)
      or (old.status = 'agreed'    and new.status = 'making')
      or (old.status = 'making'    and new.status = 'installed')
    ) then
      raise exception '이 상태로는 바꿀 수 없어요.';
    end if;
    -- 확정가 안내 단계에서만 확정가를 새로 넣거나 고친다.
    if new.status = 'quoted' and new.confirmed_price is null then
      raise exception '확정가를 입력해 주세요.';
    end if;
  else
    -- 회원: 확정가 안내 상태에서 동의 또는 취소만.
    if not (old.status = 'quoted' and new.status in ('agreed', 'canceled'))
       or new.confirmed_price is distinct from old.confirmed_price then
      raise exception '확정가 동의 또는 취소만 할 수 있어요.';
    end if;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

create trigger orders_check_update before update on public.orders
  for each row execute function public.check_order_update();

-- ============================================================
-- 3. 권한과 RLS (DB.md 4절) — 적히지 않은 동작은 모두 막는다.
-- ============================================================
alter table public.makers       enable row level security;
alter table public.maker_photos enable row level security;
alter table public.prices       enable row level security;
alter table public.orders       enable row level security;
alter table public.order_photos enable row level security;

grant select on public.makers, public.maker_photos, public.prices to anon, authenticated;
grant insert, update on public.makers to authenticated;
grant insert, delete on public.maker_photos to authenticated;
grant insert, update, delete on public.prices to authenticated;
grant select, insert, update on public.orders to authenticated;
grant select, insert on public.order_photos to authenticated;

-- 4-1. makers
create policy "makers: 실사 완료 공방은 누구나 보기" on public.makers
  for select to anon, authenticated using (is_verified or public.is_admin());
create policy "makers: 관리자 만들기" on public.makers
  for insert to authenticated with check (public.is_admin());
create policy "makers: 관리자 고치기" on public.makers
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- 4-2. maker_photos
create policy "maker_photos: 실사 완료 공방 사진 보기" on public.maker_photos
  for select to anon, authenticated using (
    public.is_admin()
    or exists (select 1 from public.makers m where m.id = maker_id and m.is_verified)
  );
create policy "maker_photos: 관리자 만들기" on public.maker_photos
  for insert to authenticated with check (public.is_admin());
create policy "maker_photos: 관리자 지우기" on public.maker_photos
  for delete to authenticated using (public.is_admin());

-- 4-3. prices
create policy "prices: 실사 완료 공방 단가 보기" on public.prices
  for select to anon, authenticated using (
    public.is_admin()
    or exists (select 1 from public.makers m where m.id = maker_id and m.is_verified)
  );
create policy "prices: 관리자 만들기" on public.prices
  for insert to authenticated with check (public.is_admin());
create policy "prices: 관리자 고치기" on public.prices
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "prices: 관리자 지우기" on public.prices
  for delete to authenticated using (public.is_admin());

-- 4-4. orders
create policy "orders: 본인 주문 또는 관리자 보기" on public.orders
  for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());
create policy "orders: 회원 주문 만들기" on public.orders
  for insert to authenticated with check (
    not public.is_admin()
    and user_id = (select auth.uid())
    and status = 'requested'
    and confirmed_price is null
    and exists (select 1 from public.makers m where m.id = maker_id and m.is_verified)
  );
create policy "orders: 회원 확정가 동의·취소" on public.orders
  for update to authenticated
  using (user_id = (select auth.uid()) and status = 'quoted' and not public.is_admin())
  with check (user_id = (select auth.uid()) and status in ('agreed', 'canceled'));
create policy "orders: 관리자 확정가·상태 변경" on public.orders
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- 4-5. order_photos
create policy "order_photos: 본인 주문 사진 또는 관리자 보기" on public.order_photos
  for select to authenticated using (
    public.is_admin()
    or exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid()))
  );
create policy "order_photos: 요청 상태의 본인 주문에만 올리기" on public.order_photos
  for insert to authenticated with check (
    exists (
      select 1 from public.orders o
      where o.id = order_id and o.user_id = (select auth.uid()) and o.status = 'requested'
    )
  );

-- ============================================================
-- 4. Storage (DB.md 4-6절)
-- ============================================================
insert into storage.buckets (id, name, public)
values ('maker-photos', 'maker-photos', true),
       ('order-photos', 'order-photos', false);

create policy "maker-photos: 관리자 올리기" on storage.objects
  for insert to authenticated with check (bucket_id = 'maker-photos' and public.is_admin());
create policy "maker-photos: 관리자 지우기" on storage.objects
  for delete to authenticated using (bucket_id = 'maker-photos' and public.is_admin());

create policy "order-photos: 회원 본인 폴더에 올리기" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'order-photos' and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy "order-photos: 본인 폴더 또는 관리자 보기" on storage.objects
  for select to authenticated using (
    bucket_id = 'order-photos'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or public.is_admin())
  );
