---
trigger: glob
globs: "js/**"
description: JavaScript에서 Supabase를 다룰 때의 규칙
---
- 모든 Supabase 호출은 { data, error }를 받고, error가 있으면
  화면에 이해할 수 있는 한국어 메시지로 보여준다.
- 목록을 불러올 때는 로딩 중 / 결과 없음 / 오류 세 상태를 모두 화면에 표시한다.
- 테이블 이름과 열 이름은 docs/DB.md에 적힌 것만 쓴다.
- 저장 버튼은 저장이 끝날 때까지 다시 누를 수 없게 한다.
