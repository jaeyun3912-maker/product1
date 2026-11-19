---
name: new-page
description: docs/pages/의 명세서를 바탕으로 새 페이지를 만든다. 새 페이지를 만들어 달라는 요청에 사용한다.
---
# 새 페이지 만들기 절차
1. 어떤 페이지인지 확인하고 docs/pages/페이지이름.md 명세서를 읽는다.
   명세서가 없으면 docs/pages/_template.md로 먼저 만들어 나에게 확인받는다.
2. AGENTS.md, docs/DESIGN.md, docs/SITEMAP.md를 다시 읽는다.
3. web/index.html을 열어 머리말, 꼬리말, 스크립트 연결 방식을 그대로 따른다.
   새 페이지는 web/에 만든다. 앱은 web/을 그대로 쓰므로 따로 만들지 않는다.
4. 명세서의 "완료 조건"을 하나씩 만족하도록 만든다.
5. 끝나면 완료 조건마다 만족 여부와, 바꾼 파일 목록을 보여준다.
