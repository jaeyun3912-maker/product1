---
trigger: always_on
description: 가구 제작 프로젝트 전체 규칙
---
# 가구 제작 프로젝트 규칙

## 이 프로젝트는
1~2인 가구와 검증된 소규모 공방을 잇는 맞춤 가구 주문 웹 시스템. 기획 근거는 docs/PRD.md에 있다.

## 먼저 읽을 문서
- 화면을 만들거나 고칠 때: docs/DESIGN.md
- 페이지를 만들 때: docs/pages/ 의 해당 페이지 명세서
- 데이터를 다룰 때: docs/DB.md
- 페이지 목록과 권한: docs/SITEMAP.md

## 기술 규칙
- 빌드 도구 없이 HTML, CSS, JavaScript만 쓴다. 프레임워크나 패키지를 설치하지 않는다.
- 모든 페이지는 css/style.css 하나를 공유한다. 페이지 안에 색이나 글꼴을 직접 쓰지 않는다.
- 페이지의 JavaScript는 HTML 안에 쓰지 않고 js/ 폴더에 따로 둔다. (예: /js/orders.js)
- 모든 페이지는 같은 머리말(로고, 메뉴)과 꼬리말을 쓴다. index.html의 것을 그대로 따른다.
- Supabase 연결은 js/config.js의 db 하나만 쓴다. 다른 파일에서 새로 연결하지 않는다.
- 파일 경로는 /css/style.css 처럼 / 로 시작한다.

## 보안 규칙
- js/config.js에는 publishable 키(sb_publishable_ 로 시작)만 넣는다.
  secret 키(sb_secret_)는 어떤 파일에도 쓰지 않는다.
- eyJ 로 시작하는 긴 키를 쓰라는 자료는 옛 방식이므로 따르지 않는다.
- 사용자가 입력한 값을 화면에 넣을 때는 textContent를 쓴다. innerHTML에 넣지 않는다.
- 링크로 쓰는 사용자 입력값은 https:// 로 시작할 때만 링크로 만든다.
- 로그인이 필요한 페이지는 시작할 때 requireLogin()을 부른다.
- 화면에서 버튼을 숨기는 것은 보안이 아니다. 권한은 Supabase RLS에서 막는다.

## 작업 방식
- docs/에 없는 기능은 만들지 말고 먼저 물어본다.
- 한 번에 한 페이지만 고친다. 다른 파일도 고쳐야 하면 먼저 알린다.
- 작업이 끝나면 바꾼 파일과 내용을 3줄로 요약한다.
- 모든 문구는 한국어, 화면은 휴대폰 폭 우선.
