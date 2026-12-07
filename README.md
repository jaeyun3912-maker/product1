# 딱맞춤 — 맞춤 가구 주문 서비스

1~2인 가구와 실사를 마친 소규모 공방을 잇는 맞춤 가구 주문 서비스예요.
하나의 저장소에서 웹 버전과 안드로이드 앱 버전을 함께 관리해요.

## 폴더 구성

```
/
├─ web/              화면과 기능 전체. 웹 배포와 앱이 모두 이 폴더를 쓴다
├─ app/
│  └─ android/       Android Studio 프로젝트. web/을 APK에 넣어 화면 전체에 띄운다
├─ docs/             기획·화면·DB 문서 (배포하지 않음)
├─ supabase/         DB 구조
└─ AGENTS.md         작업 규칙
```

- 화면과 기능은 web/에서만 만들고 고쳐요. 앱용 복사본은 따로 없어요.
- web/은 빌드 도구 없이 HTML, CSS, JavaScript 그대로예요.
- 웹과 앱은 같은 Supabase 데이터베이스를 써요.
- web/은 PWA예요. 배포된 사이트에서 휴대폰 브라우저의 "홈 화면에 추가"로 설치할 수 있어요.
  (안드로이드 앱 안과, 파일을 더블클릭해 연 화면에서는 PWA가 꺼져 있어요.)

## 첫 운영 범위 (docs/PRD.md 4-0절)

수납장 1품목 · 소재 2가지 · 문 2가지 · 공방 1~2곳으로 시작해요.

| 화면 | 파일 | 상태 |
|---|---|---|
| 소개 | `web/index.html` | 완성 |
| 가격 확인 | `web/estimate.html` | 완성 |
| 이용 방법 · 비교 | `web/how.html` · `web/compare.html` | 완성 |
| 공방 추천 | `web/recommend.html` | 완성 (공방 데이터 입력 후 시험 필요) |
| 공방 프로필 | `web/maker.html` | 완성 (공방 데이터 입력 후 시험 필요) |
| 로그인 · 내 주문 · 관리자 | — | 첫 달은 만들지 않음. 주문은 카카오톡 채널, 관리는 Supabase 대시보드 |

### 운영 시작 전에 할 일

1. **카카오톡 채널 주소 넣기**: `web/js/shop.js` 맨 위 `KAKAO_CHANNEL_URL = ''`에 채널 주소(`https://pf.kakao.com/...`)를 넣는다.
   비어 있으면 주문 요청 구역에 "카카오톡 채널 준비 중"(누를 수 없음)이 나온다.
2. **공방 데이터 넣기** (Supabase 대시보드 → Table Editor)
   - `makers`: 공방 이름, 제작자 이름, 배송·설치비, `is_verified` = true, `verified_at` = 실사일
   - `prices`: `item` = `cabinet`, `material` = `lpm` 또는 `ply`, 기본가·㎡당 가격·문 가격·최대 치수·제작 기간
   - `maker_photos`: Storage `maker-photos`에 사진을 올리고, 경로와 `kind`(`workshop` 작업장 / `work` 제작 사례)를 넣는다
3. **시험**: 가격 확인 → 공방 추천 → 공방 프로필 → 요청 내용 복사까지 가상 주문 3건

공방별 가격 계산식은 `web/js/shop.js`의 `Shop.makerPrice` 하나뿐이고, 가격 확인·추천·프로필이 모두 이것을 써요.

## 웹 버전 배포 (GitHub → Cloudflare Workers)

이미 연결되어 있어요. Cloudflare 대시보드 → Workers & Pages의 `ttakmatchum` Worker(예전 이름 `product1`)가 이 저장소의 `main`을 보고 있어서,
`main`에 push할 때마다 자동으로 다시 배포돼요. 주소: `https://ttakmatchum.team5.workers.dev` (2026-12-08 변경, 예전 주소 `product1.jaeyun3912.workers.dev`는 열리지 않아요)

| 할 일 | 하는 곳 |
|---|---|
| 배포 성공 확인 | product1 → Deployments (초록색이면 성공, 빨간색이면 빌드 로그 확인) |
| 주소 이름 바꾸기 | product1 → Settings → General → Name. 바꾸면 옛 주소는 열리지 않아요 |
| 내 도메인 연결 | product1 → Settings → Domains & Routes → Add → Custom domain |

- 예전 안내의 Cloudflare **Pages**(`*.pages.dev`)가 아니라 **Workers**(`*.workers.dev`)로 배포해요.
- Supabase 무료 프로젝트는 1주일쯤 쓰지 않으면 일시정지돼요. 가격 확인에서 "가격 정보를 불러오지 못했어요"가 나오면
  Supabase 대시보드에서 프로젝트를 Restore 하세요. 발표·시연 전날과 당일 아침에 한 번씩 사이트를 열어 확인해요.

## 발표용 가상 데이터

진짜 공방과 아직 연결하지 않아서, 공방 정보와 가격은 가상 데이터예요. 모든 페이지 머리말 아래에 "시범 화면" 표시가 있어요.
가상 공방 이름은 `supabase/seed/demo_makers.sql`을 Supabase SQL Editor에서 실행해 넣어요.

## 앱 버전 APK 만들기 (Android Studio)

1. Android Studio를 설치하고 **File → Open**에서 `app/android` 폴더를 열어요.
2. 처음 열면 Gradle 동기화가 자동으로 진행돼요. SDK나 Gradle을 설치하라는 안내가 나오면 따라요.
3. **Build → Build App Bundle(s) / APK(s) → Build APK(s)** 를 누르면
   `app/android/app/build/outputs/apk/debug/app-debug.apk`가 만들어져요.
4. 다른 사람에게 줄 APK는 **Build → Generate Signed App Bundle / APK**로 서명해서 만들어요.
   서명 키 파일(`.jks`)은 저장소에 올리지 않아요(`.gitignore`에 등록됨).

빌드할 때 그 시점의 web/ 파일이 APK에 들어가요(`app/android/app/build.gradle.kts`의 `assets.srcDirs`).
web/을 고친 뒤 APK를 다시 빌드하면 앱도 새 버전이 돼요. 이미 설치된 앱은 새 APK를 설치해야 바뀌어요.

## 확인할 것

- 로그인 페이지를 만든 뒤에는 Supabase → Authentication → URL Configuration에
  웹 배포 주소(`*.pages.dev`)와 앱 주소(`https://appassets.androidplatform.net`)를 등록한다.
- 주문 요청의 사진 올리기를 만들 때는 앱(MainActivity)에 파일 선택 처리를 추가해야 한다.
