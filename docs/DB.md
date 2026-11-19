# DB — 맞춤 가구 주문 플랫폼 MVP 데이터 설계

> 작성일: 2026년 11월 5일 · 데이터베이스: Supabase (Postgres)  
> 기준 문서: [SITEMAP.md](SITEMAP.md), [PRD.md](PRD.md) · SQL: [supabase/migrations/20261105000000_furniture_mvp.sql](../supabase/migrations/20261105000000_furniture_mvp.sql) (2026-11-05 적용)

---

## 0. 설계 전제

| 항목 | 정한 내용 |
|---|---|
| 회원 정보 | Supabase Auth의 `auth.users`가 관리. 테이블을 만들지 않고, 다른 테이블은 `auth.users.id`만 참조 |
| 관리자 구분 | Auth 사용자의 `app_metadata.role = 'admin'`으로 구분. 운영팀이 Supabase 대시보드에서 직접 지정 (회원이 스스로 바꿀 수 없는 값) |
| 사진 파일 | 파일은 Supabase **Storage**에 저장하고, 테이블에는 Storage 경로(글자)만 저장 |
| 공방 계정 | 없음. 공방은 로그인하지 않음 (PRD 3절) |
| 종류 표기 | 글자 / 숫자 / 날짜 / 참거짓. 괄호 안은 Postgres 실제 타입 |

---

## 1. 테이블 목록 (5개)

| 테이블 | 뜻 | 왜 필요한가 | PRD 기능 |
|---|---|---|:---:|
| `makers` | 공방 | 추천·프로필에 보여 줄 공방과 실사 여부 | F2, F3, F5 |
| `maker_photos` | 공방 사진 | 작업장 사진, 제작 사례 사진 (공방 1곳에 여러 장) | F3, F5 |
| `prices` | 단가표 | 공방별·품목별·소재별 단가. 가격 범위와 공방별 가격 계산에 사용 | F1, F2, F5 |
| `orders` | 주문 | 주문 요청, 확정가, 상태 | F4, F5 |
| `order_photos` | 주문 공간 사진 | 회원이 올린 공간 사진 (주문 1건에 여러 장) | F4, F5 |

**관계**

| 관계 | 설명 |
|---|---|
| `makers` 1 : N `maker_photos` | 공방 1곳에 사진 여러 장 |
| `makers` 1 : N `prices` | 공방 1곳에 품목×소재 단가 여러 줄 |
| `makers` 1 : N `orders` | 공방 1곳에 주문 여러 건 |
| `auth.users` 1 : N `orders` | 회원 1명에 주문 여러 건 |
| `orders` 1 : N `order_photos` | 주문 1건에 공간 사진 여러 장 |

**정해진 값 목록** (글자 열에 들어갈 수 있는 값)

| 열 | 값 | 뜻 |
|---|---|---|
| `item` | `cabinet` / `desk` / `gap` / `shoe` / `shelf` | 수납장 / 책상 / 틈새장 / 신발장 / 선반 |
| `material` | `lpm` / `ply` / `oak` | LPM 화이트 / 자작 합판 / 오크 원목 |
| `door` | `open` / `door` / `door_drawer` | 오픈형 / 여닫이 문 / 문 + 서랍 |
| `kind` (공방 사진) | `workshop` / `work` | 작업장 사진 / 제작 사례 사진 |
| `status` (주문) | `requested` / `quoted` / `agreed` / `making` / `installed` / `canceled` | 요청됨 / 확정가 안내 / 동의함 / 제작 중 / 설치 완료 / 취소 |

---

## 2. 테이블별 열

### 2-1. `makers` — 공방

| 열 이름 | 뜻 | 종류 | 필수 | 기본값 |
|---|---|---|:---:|---|
| `id` | 공방 번호 | 글자 (uuid) | ✅ | 자동 생성 |
| `name` | 공방 이름 | 글자 (text) | ✅ | — |
| `maker_name` | 실제 제작자 이름 | 글자 (text) | ✅ | — |
| `install_fee` | 배송·설치비 (원) | 숫자 (integer) | ✅ | 0 |
| `is_verified` | 실사 완료 여부. 참이어야 추천·프로필에 노출 | 참거짓 (boolean) | ✅ | 거짓 |
| `verified_at` | 실사 완료일 | 날짜 (date) | — | 없음 |
| `created_at` | 등록 시각 | 날짜 (timestamptz) | ✅ | 지금 |

### 2-2. `maker_photos` — 공방 사진

| 열 이름 | 뜻 | 종류 | 필수 | 기본값 |
|---|---|---|:---:|---|
| `id` | 사진 번호 | 글자 (uuid) | ✅ | 자동 생성 |
| `maker_id` | 어느 공방 사진인지 (`makers.id`) | 글자 (uuid) | ✅ | — |
| `kind` | 작업장 / 제작 사례 | 글자 (text) | ✅ | — |
| `path` | Storage 파일 경로 | 글자 (text) | ✅ | — |
| `created_at` | 올린 시각 | 날짜 (timestamptz) | ✅ | 지금 |

### 2-3. `prices` — 단가표

공방·품목·소재 조합마다 1줄입니다. 이 줄이 있으면 "그 공방이 그 품목·소재를 만들 수 있다"는 뜻입니다.

| 열 이름 | 뜻 | 종류 | 필수 | 기본값 |
|---|---|---|:---:|---|
| `id` | 단가 번호 | 글자 (uuid) | ✅ | 자동 생성 |
| `maker_id` | 어느 공방 단가인지 (`makers.id`) | 글자 (uuid) | ✅ | — |
| `item` | 품목 | 글자 (text) | ✅ | — |
| `material` | 소재 | 글자 (text) | ✅ | — |
| `base_price` | 기본 제작비 (원) | 숫자 (integer) | ✅ | — |
| `area_price` | 판재 1㎡당 가격 (원) | 숫자 (integer) | ✅ | — |
| `door_price` | 여닫이 문 추가 가격 (원) | 숫자 (integer) | ✅ | 0 |
| `drawer_price` | 서랍 추가 가격 (원) | 숫자 (integer) | ✅ | 0 |
| `max_width` | 만들 수 있는 최대 가로 (mm) | 숫자 (integer) | ✅ | — |
| `max_height` | 만들 수 있는 최대 높이 (mm) | 숫자 (integer) | ✅ | — |
| `max_depth` | 만들 수 있는 최대 깊이 (mm) | 숫자 (integer) | ✅ | — |
| `lead_days` | 예상 제작 기간 (일) | 숫자 (integer) | ✅ | — |
| `updated_at` | 마지막 수정 시각 | 날짜 (timestamptz) | ✅ | 지금 |

* 같은 공방·품목·소재 조합은 1줄만 허용합니다.
* **공방별 가격** = `base_price` + 판재 면적 × `area_price` + (문이면 `door_price`) + (문+서랍이면 `door_price` + `drawer_price`) + `makers.install_fee`
* **가격 범위**(P1) = 그 사양을 만들 수 있는 실사 완료 공방들의 공방별 가격 중 최저 ~ 최고

### 2-4. `orders` — 주문

| 열 이름 | 뜻 | 종류 | 필수 | 기본값 |
|---|---|---|:---:|---|
| `id` | 주문 번호 | 글자 (uuid) | ✅ | 자동 생성 |
| `user_id` | 주문한 회원 (`auth.users.id`) | 글자 (uuid) | ✅ | 로그인한 회원 |
| `maker_id` | 고른 공방 (`makers.id`) | 글자 (uuid) | ✅ | — |
| `item` | 품목 | 글자 (text) | ✅ | — |
| `width` | 가로 (mm) | 숫자 (integer) | ✅ | — |
| `height` | 높이 (mm) | 숫자 (integer) | ✅ | — |
| `depth` | 깊이 (mm) | 숫자 (integer) | ✅ | — |
| `material` | 소재 | 글자 (text) | ✅ | — |
| `door` | 문·서랍 | 글자 (text) | ✅ | `open` |
| `estimated_price` | 요청 시점에 보여 준 공방별 가격 (원) | 숫자 (integer) | ✅ | — |
| `contact_name` | 연락받을 이름 | 글자 (text) | ✅ | — |
| `contact_phone` | 연락처 | 글자 (text) | ✅ | — |
| `install_date` | 희망 설치일 | 날짜 (date) | ✅ | — |
| `confirmed_price` | 확정가 (원). 관리자가 입력 | 숫자 (integer) | — | 없음 |
| `status` | 주문 상태 | 글자 (text) | ✅ | `requested` |
| `created_at` | 요청 시각 | 날짜 (timestamptz) | ✅ | 지금 |
| `updated_at` | 마지막 변경 시각 | 날짜 (timestamptz) | ✅ | 지금 |

* `estimated_price`는 공방별 가격이 나중에 바뀌어도, 회원이 요청할 때 본 금액을 관리자가 확인할 수 있게 남겨 둡니다.

### 2-5. `order_photos` — 주문 공간 사진

| 열 이름 | 뜻 | 종류 | 필수 | 기본값 |
|---|---|---|:---:|---|
| `id` | 사진 번호 | 글자 (uuid) | ✅ | 자동 생성 |
| `order_id` | 어느 주문 사진인지 (`orders.id`) | 글자 (uuid) | ✅ | — |
| `path` | Storage 파일 경로 | 글자 (text) | ✅ | — |
| `created_at` | 올린 시각 | 날짜 (timestamptz) | ✅ | 지금 |

---

## 3. 페이지별 테이블 사용

R = 읽기 · C = 저장 · U = 수정 · D = 삭제 · — = 쓰지 않음

| 페이지 | `makers` | `maker_photos` | `prices` | `orders` | `order_photos` | 하는 일 |
|---|:---:|:---:|:---:|:---:|:---:|---|
| P1 `index.html` | R | — | R | — | — | 실사 완료 공방의 단가로 가격 범위·제작 기간 계산 |
| P2 `recommend.html` | R | — | R | — | — | 사양을 만들 수 있는 공방 최대 3곳과 공방별 가격 |
| P3 `maker.html` | R | R | — | — | — | 제작자 이름, 실사 완료일, 작업장·제작 사례 사진 |
| P4 `login.html` | — | — | — | — | — | Supabase Auth만 사용 |
| P5 `orders.html` | R | — | R | R · C · U | R · C | 주문 요청서 저장(공방별 가격 다시 계산), 공간 사진 저장, 내 주문 목록, 확정가 동의·취소 |
| P6 `admin/index.html` | R · C · U | R · C · D | R · C · U · D | R · U | R | 공방 등록·수정·실사 처리, 사진 등록·교체, 단가표 입력·수정·삭제, 확정가 입력·상태 변경 |

* 공방(`makers`)과 주문(`orders`)은 **누구도 삭제하지 않습니다.** 공방을 내릴 때는 `is_verified`를 거짓으로, 주문을 멈출 때는 `status`를 `canceled`로 바꿉니다.

---

## 4. 접근 규칙 (Row Level Security)

모든 테이블에 RLS를 켭니다. 아래에 적힌 경우만 허용하고, 적히지 않은 동작은 모두 막습니다.

### 4-1. `makers` — 공방

| 동작 | 방문자 | 회원 | 관리자 |
|---|---|---|---|
| 보기 | 실사 완료(`is_verified` 참)인 공방만 | 실사 완료인 공방만 | 모든 공방 |
| 만들기 | ❌ | ❌ | ✅ |
| 고치기 | ❌ | ❌ | ✅ (실사 완료 처리 포함) |
| 지우기 | ❌ | ❌ | ❌ |

### 4-2. `maker_photos` — 공방 사진

| 동작 | 방문자 | 회원 | 관리자 |
|---|---|---|---|
| 보기 | 실사 완료 공방의 사진만 | 실사 완료 공방의 사진만 | 모든 사진 |
| 만들기 | ❌ | ❌ | ✅ |
| 고치기 | ❌ | ❌ | ❌ (교체는 지우고 새로 올림) |
| 지우기 | ❌ | ❌ | ✅ |

### 4-3. `prices` — 단가표

| 동작 | 방문자 | 회원 | 관리자 |
|---|---|---|---|
| 보기 | 실사 완료 공방의 단가만 | 실사 완료 공방의 단가만 | 모든 단가 |
| 만들기 | ❌ | ❌ | ✅ |
| 고치기 | ❌ | ❌ | ✅ |
| 지우기 | ❌ | ❌ | ✅ (그 품목·소재를 더 이상 만들지 않을 때) |

### 4-4. `orders` — 주문

| 동작 | 방문자 | 회원 | 관리자 |
|---|---|---|---|
| 보기 | ❌ | **본인 주문만** (`user_id` = 내 id) | 모든 주문 |
| 만들기 | ❌ | 아래 조건을 모두 지킬 때만 | ❌ (관리자는 주문하지 않음) |
| 고치기 | ❌ | 아래 조건을 모두 지킬 때만 | 아래 조건을 모두 지킬 때만 |
| 지우기 | ❌ | ❌ | ❌ |

**회원이 주문을 만들 때**
* `user_id`는 반드시 본인 id
* `status`는 `requested`, `confirmed_price`는 비어 있어야 함
* `maker_id`는 실사 완료 공방이어야 함

**회원이 주문을 고칠 때** (확정가 동의·취소)
* 본인 주문이고, 현재 `status`가 `quoted`(확정가 안내)일 때만
* `status`를 `agreed`(동의함) 또는 `canceled`(취소)로만 바꿀 수 있음
* 다른 열(사양, 금액, 연락처 등)은 바꿀 수 없음

**관리자가 주문을 고칠 때**
* `confirmed_price`와 `status`만 바꿀 수 있음
* 상태는 정해진 순서로만: `requested` → `quoted`(확정가 입력과 함께) / `agreed` → `making` → `installed`
* `status`가 `agreed` 이후(`agreed`, `making`, `installed`)이면 `confirmed_price`를 바꿀 수 없음 — PRD F4 "확정가 동의 이후 금액은 바뀌지 않는다"
* 회원 쪽 동작(`agreed`, `canceled`)은 관리자가 대신 하지 않음

### 4-5. `order_photos` — 주문 공간 사진

| 동작 | 방문자 | 회원 | 관리자 |
|---|---|---|---|
| 보기 | ❌ | 본인 주문의 사진만 | 모든 사진 |
| 만들기 | ❌ | 본인 주문이고 `status`가 `requested`일 때만 | ❌ |
| 고치기 | ❌ | ❌ | ❌ |
| 지우기 | ❌ | ❌ | ❌ |

### 4-6. Storage (사진 파일)

| 저장소(bucket) | 공개 여부 | 올리기 | 보기 |
|---|---|---|---|
| `maker-photos` | 공개 | 관리자만 | 누구나 |
| `order-photos` | 비공개 | 회원 본인 폴더(`{user_id}/…`)에만 | 회원 본인 폴더, 관리자 전체 |

* `maker-photos`를 공개로 두면 실사 전 공방의 사진 파일도 주소를 알면 열립니다. 주소는 `maker_photos` 테이블에서만 얻을 수 있고, 그 테이블은 실사 완료 공방만 보여 주므로 MVP에서는 허용합니다.
