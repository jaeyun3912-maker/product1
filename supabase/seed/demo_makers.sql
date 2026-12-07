-- 발표용 가상 공방 데이터 (2026-12-08)
-- 시범 지역(서울 마포구·서대문구)의 가상 공급자 3곳 + 실사 전 1곳과, 각 공방의 단가표를 넣는다.
-- 공방 · 목공소 · 가구 제작소가 하나씩 보이도록 했다. 모두 가상의 이름이며 사이트의 "시범 화면" 표시와 함께 쓴다.
-- 가격 계산값은 예전 시험 데이터와 같다 (기본 수납장 1280×740×400 LPM 오픈형 약 46만~60만 원).
-- 실행: Supabase 대시보드 → SQL Editor → 전부 붙여 넣고 아무것도 선택하지 않은 채 Run.
-- 여러 번 실행해도 같은 이름의 공방이 이미 있으면 다시 넣지 않는다.

with demo(name, maker_name, install_fee, is_verified, verified_at, f, days, maxw) as (
  values
    ('연남 나무작업실',             '김도윤', 60000, true,  date '2026-11-12', 1.00, 18, 2400),
    ('망원 목공소',                 '이서준', 50000, true,  date '2026-11-19', 0.90, 14, 2000),
    ('신촌 가구제작소',             '박하은', 70000, true,  date '2026-11-26', 1.15, 21, 2400),
    ('합정 우드스튜디오 (실사 전)', '최지우', 60000, false, null,              1.00, 18, 2400)
),
m as (
  insert into public.makers (name, maker_name, install_fee, is_verified, verified_at)
  select d.name, d.maker_name, d.install_fee, d.is_verified, d.verified_at
  from demo d
  where not exists (select 1 from public.makers x where x.name = d.name)
  returning id, name
)
insert into public.prices (maker_id, item, material, base_price, area_price, door_price, drawer_price, max_width, max_height, max_depth, lead_days)
select m.id, i.item, t.material,
  round(i.base * d.f)::int,
  round(120000 * t.mul * d.f)::int,
  round(60000 * d.f)::int,
  round(80000 * d.f)::int,
  d.maxw, 2400, 800,
  d.days + t.extra_days
from m
join demo d on d.name = m.name
cross join (values ('cabinet',150000),('desk',160000),('gap',110000),('shoe',150000),('shelf',90000)) as i(item, base)
cross join (values ('lpm',1.00,0),('ply',1.35,3),('oak',2.10,7)) as t(material, mul, extra_days);

-- 확인: 공방 4줄, 공방마다 단가 15줄이 나오면 성공
select mk.name, mk.maker_name, mk.is_verified, mk.verified_at, count(p.id) as price_rows
from public.makers mk left join public.prices p on p.maker_id = mk.id
group by mk.id order by mk.verified_at nulls last;
