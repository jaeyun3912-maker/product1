---
trigger: glob
globs: "web/admin/**"
description: 관리자 페이지 규칙 (web/admin/ 폴더에만 적용)
---
- 이 폴더의 모든 페이지는 시작할 때 isAdmin()을 확인하고,
  관리자가 아니면 첫 화면(../index.html)으로 보낸다.
- 실제 권한은 Supabase RLS 정책에서 막는다. RLS를 바꿔야 하면
  docs/DB.md부터 고치고 나에게 먼저 알린다.
- 삭제처럼 되돌릴 수 없는 작업에는 한 번 더 확인하는 단계를 둔다.
- 관리자 화면은 표 중심으로, 장식 없이 만든다.
