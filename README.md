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

## 웹 버전 배포 (GitHub → Cloudflare Pages)

Cloudflare 대시보드 → Workers & Pages → Create → Pages → Connect to Git → 이 저장소를 고른 뒤:

| 설정 | 값 |
|---|---|
| Production branch | `main` |
| Framework preset | None |
| Build command | (비움) |
| Build output directory | `web` |

이후 `main`에 push할 때마다 web/이 다시 배포돼요.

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
