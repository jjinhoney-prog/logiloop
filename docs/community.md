# 물류 문답 1차

## 화면·표·상태 흐름

| 화면 | 역할 |
| --- | --- |
| `/community` | 공개 질문, 답변 수, 업종·지역·온도대 필터. 화주 요청은 `/requests` 탭으로 연결 |
| `/community/ask` | 비회원 접수. 개인정보 기재 금지 안내와 선택 이메일 |
| `/community/[id]` | 공개 질문·답변, 업체 상세, 조건을 채운 견적 요청, 답변이 있을 때 QAPage |
| `/partnership/manage#접수번호.토큰` | 기존 30일 전용 링크로 공개 질문 불러오기·답변 접수 |
| `/admin/community` | 본문·제목 수정 후 승인, 반려, 질문 내리기, 운영팀 질문 작성 |
| `/partners/[id]` | 해당 업체의 공개 답변과 답변 N건 |

`community_posts`: question / shipper·operator / pending → published·rejected·archived. 운영팀 질문도 pending으로 작성한 뒤 승인합니다. `community_answers`: 질문·업체 접수·공개 매물 FK / pending → published·rejected. 답변 내리기는 rejected를 사용합니다. 모든 관리자 변경은 권한 검사 후 revision 비교 및 조건부 갱신으로 충돌을 차단합니다. 공개 질문·공개 업체가 사라지면 관련 답변도 공개 조회에서 제외됩니다.

공개 조회는 필드 허용 목록을 사용하고 반환 객체도 다시 구성합니다. 이메일은 서버 DB에만 저장하며 관리자 클라이언트 props에도 전달하지 않습니다. 제목·본문의 개인정보는 승인 전에 관리자가 삭제합니다. 토큰은 기존 fragment 방식으로 읽고 POST 본문에만 넣습니다. 전용 화면·API는 no-referrer이며 응답은 no-store입니다. 질문 알림은 기존 Resend 내부 수신 주소만 사용하며 키가 없으면 생략하고 발송 실패가 접수를 취소하지 않습니다. 화주·업체 메일은 보내지 않습니다.

## SQL 적용 방법

이번 작업에서는 SQL을 실행하지 않았습니다. 별도 운영 적용 승인 후 기존 마이그레이션이 반영된 DB의 SQL Editor에서 `supabase/011_community.sql`을 실행합니다. RLS 활성화, anon·authenticated 권한 회수, service_role 권한 부여를 확인합니다. `schema.sql`은 초기 3개 표만 정의하는 파일이므로 수정하지 않았습니다. 새 표는 빈 상태로 시작하며 seed는 없습니다. 2차 소식은 명명된 kind 제약을 확장하고 이미 마련한 expires_at을 사용하면 됩니다.

## 손으로 확인하는 순서

1. 가상 DB 환경에서 `/community/ask`에 질문과 선택 이메일을 제출합니다. 목록·직접 주소·사이트맵에 아직 나오지 않는지 확인합니다.
2. `/admin/community`에서 연락처·광고를 지우고 승인합니다. 목록 필터, 상세 및 사이트맵에 게시되는지 확인합니다.
3. 승인된 등록 업체의 전용 링크에서 질문을 불러오고 답변합니다. 승인 전에는 공개되지 않아야 합니다.
4. 관리자에서 답변을 수정 후 승인합니다. 질문과 업체 상세에 `답변 1건`, 업체 이름·링크, 견적 요청 조건을 확인합니다.
5. 잘못된·만료된 링크, 미공개 업체가 답변할 수 없는지 확인합니다. 페이지 원문·사이트맵·공개 요청 URL 및 Referer에 이메일·토큰이 없는지 확인합니다.
6. 답변 반려·질문 내리기 후 공개 화면과 사이트맵을 확인합니다. 운영팀 작성 질문은 승인 후 지정 안내 문구가 나오는지 확인합니다.

## 2차로 남긴 것

업체 소식·만료 처리, 회원 계정, 댓글·좋아요·쪽지, 외부 알림, 관계사 분류, 비용 비교 연결, 홈 수정, 측정 이벤트는 포함하지 않습니다. 승인 담당자의 개인정보·광고 검수는 자동화하지 않습니다.

## 작업 보고

### 최초 실행 기록

구현 파일 27개(추가 18·수정 9)를 이 워크트리에 남겼습니다. 커밋 목록은 없습니다. 현재 브랜치는 `jjinhoney-prog/community-qa`, HEAD는 `1ae5dae`입니다. `feat/community` 변경은 Git 로그 쓰기에서 `Operation not permitted`로 실패했고, 로컬 커밋을 포함한 권한 요청은 `Rejected("approval request failed")`로 실행되지 않았습니다.

| 명령 | 실제 출력 요약 | 종료 코드 |
| --- | --- | --- |
| `npm run check` | `Test Files 35 passed (35)` / `Tests 213 passed (213)` / `✓ Compiled successfully`; lint·typecheck·build 통과 | 0 |
| `npm run e2e` | `114 failed` | 1 |
| `npm run e2e:admin` | `30 failed` / `4 did not run` | 1 |

check의 마지막 출력 줄은 `ƒ (Dynamic) server-rendered on demand`입니다. 로그: `output/community/check.log`, `output/community/e2e.log`, `output/community/e2e-admin.log` (Git 제외). E2E 실패는 테스트 본문 전에 발생한 Chromium 실행 차단이며 앱 동작 실패를 확인한 결과가 아닙니다. 오류: `bootstrap_check_in org.chromium.Chromium.MachPortRendezvousServer: Permission denied (1100)`. 샌드박스 밖 실행 요청은 두 명령 모두 `approval request failed`로 실행되지 않았습니다.

계획과 달라진 사항:
- 브라우저 E2E는 실행 차단으로 통과하지 못했습니다. 실제 저장·승인 함수와 격리 메모리 DB를 연결한 추가 테스트로 핵심 상태 흐름을 확인했지만 브라우저 검증을 대체하지는 않습니다.
- 필요한 Playwright Chromium이 없어 이 워크트리의 `node_modules/.cache/ms-playwright`에 설치했습니다. 재실행 시 `PLAYWRIGHT_BROWSERS_PATH="$PWD/node_modules/.cache/ms-playwright"`를 지정합니다.
- `PRODUCT.md`가 없어서 README·기존 화주 요청 코드를 따랐습니다. `schema.sql`은 전체 통합 정의가 아니므로 초기 스키마를 그대로 두고 011 파일만 추가했습니다.
- `docs/*` 제외 규칙에 `!docs/community.md`를 추가해 요청한 산출물이 추적 대상이 되게 했습니다.
- 기존 `listing-seo.test.ts`는 문답 사이트맵 조회 mock과 공개 문답 주소 검증을 추가했습니다. 메뉴 변경으로 수정한 기존 테스트는 없습니다. 새 단위 테스트로 문답 메뉴와 기존 화주 요청 breadcrumb를 검증했습니다.
- 워크트리 밖 수정 금지에 따라 Obsidian 볼트에는 기록하지 않았습니다.

미완료: `feat/community` 브랜치·기능 커밋, 브라우저 E2E 통과 및 화면 검수. 구현·SQL·테스트·문서는 저장되어 있습니다. 운영 DB/Supabase 실행, 실제 메일 발송, push·병합·배포는 하지 않았습니다.

RESULT: 부분성공 — 구현과 check는 통과했으나 샌드박스 권한 제한으로 E2E·브랜치 변경·커밋을 완료하지 못했습니다.


### 2026-12-09 1차 보완 실행

- 요청: 이메일 칸의 접근 가능한 이름 수정, 같은 형태의 안내문 분리, check 검증, 브랜치 이름 변경 및 기능 단위 커밋.
- 실제 수정: `components/community/question-form.tsx`의 이메일 라벨·입력·설명을 분리하고 `htmlFor`·`useId`·`aria-describedby`로 연결했습니다. `app/globals.css`에 분리된 칸의 기존 간격을 유지했습니다.
- 같은 형태 보완: `components/partnership/profile-fields.tsx`의 공개 범위, `warehouse-fields.tsx`의 공간 소개·공개 범위, `brand-fields.tsx`의 로고 파일 안내도 라벨 밖으로 옮기고 설명으로 연결했습니다. 창고 소개의 기존 오류 설명 연결도 유지했습니다.
- 이번 실행에서 고친 파일: 위 코드 5개와 `docs/community.md`, 총 6개. 기존 미커밋 1차 구현은 보존했습니다. 테스트 기대값은 변경하지 않았습니다.
- 후속 승인·업체 답변·공개·반려·내리기 흐름은 관련 코드와 기존 테스트를 대조했습니다. 브라우저에서 후속 단계가 통과하는지는 똑똑키 재검수 대상입니다.
- 검증: 최종 `npm run check` 종료 코드 0. lint·typecheck·단위 테스트·build 통과. `Test Files 35 passed (35)`, `Tests 213 passed (213)`. 마지막 비어 있지 않은 출력 줄: `ƒ  (Dynamic)  server-rendered on demand`. 로그: `/private/tmp/community-rework-check.log`. `git diff --check` 통과.
- E2E: 이번에는 지시대로 실행하지 않았습니다. 사용자 제공 검수 결과는 일반 E2E 12 failed / 99 passed(기준 커밋에서도 동일 12건 실패), 관리자 E2E 8 failed / 26 passed(기존 실패 6건 + 문답 신규 실패 2건)입니다. 이는 이번 실행의 측정 결과가 아닙니다. 기존 실패 수정은 하지 않았습니다.
- `.gitignore`: 기존 변경은 `!docs/community.md` 한 줄뿐입니다. 필수 문서를 추적하기 위한 것으로 유지했습니다. 테스트 산출물·개인 설정 때문인 변경은 없습니다. `test-results/`와 `.env*`는 스테이징·커밋하지 않았습니다.
- 브랜치·커밋: 커밋 목록 없음. `git branch -m feat/community`는 `HEAD.lock: Operation not permitted`, `git add`는 `index.lock: Operation not permitted`로 실패했습니다. 두 명령의 샌드박스 밖 재실행 요청도 승인 시스템이 `Rejected("approval request failed")`로 거절했습니다. 현재 브랜치는 `jjinhoney-prog/community-qa`, HEAD는 `1ae5dae`입니다.
- 다음 할 일: Git 쓰기 차단을 해소한 뒤 `feat/community`로 변경하고 저장·승인/API, 공개 화면·업체 답변, 테스트·문서 단위로 커밋합니다. 똑똑키가 E2E를 다시 실행합니다.
- push·배포·운영 DB·실제 메일 발송은 하지 않았습니다. 원래 지시의 워크트리 밖 파일 수정 금지에 따라 Obsidian에는 기록하지 않았습니다.

RESULT: 부분성공 — 폼 보완과 check는 완료했으나 Git 쓰기 차단 및 승인 요청 실패로 브랜치 변경·커밋은 미완료입니다.

### 2026-12-09 2차 보완 — TK-20261209-900dddaa52274373a5820f2fd664f94f

- 질문 폼(운영팀 작성 포함), 업체 답변 폼, 관리자 질문·답변 수정 폼의 모든 칸을 `label htmlFor`와 컨트롤 `id`로 분리했습니다. 숨김 웹사이트 칸도 같은 기준을 적용했습니다. `useId`와 관리자 행 종류·ID를 조합해 반복 렌더링의 ID 충돌을 방지합니다.
- 개인정보 안내는 제목·내용, 관리자 검수 안내는 제목·본문, 이메일 안내는 이메일에 `aria-describedby`로 연결했습니다. 업체 질문 내용 확인 영역도 질문 선택란의 설명으로 연결했습니다.
- 같은 문제가 있는 공개 목록 필터의 업종·지역·온도대도 분리했습니다. 기존 `community-field` 스타일로 간격을 유지했습니다.
- 수정 파일: `components/community/question-form.tsx`, `components/community/partner-answers.tsx`, `components/community/admin.tsx`, `app/community/page.tsx`, `docs/community.md` (5개).
- `app/admin/community/page.tsx`는 `CommunityAdmin`을 렌더링하며 자체 폼이 없습니다. `actions.ts`에도 폼 마크업이 없어 수정하지 않았습니다.

#### getByLabel 전체 대조

테스트 두 개를 끝까지 읽고 소스의 표시 글자와 명시적 라벨 연결을 대조했습니다. 아래 결과는 코드 대조이며 브라우저 E2E 통과를 의미하지 않습니다.

| 테스트 단계 | 테스트 라벨 | 수정 후 화면 라벨 | 결과 |
| --- | --- | --- | --- |
| 비회원·운영팀 질문 | 제목 | 제목 | 일치 |
| 비회원·운영팀 질문 | 내용 | 내용 | 일치 |
| 비회원·운영팀 질문 | 업종 | 업종 | 일치 |
| 비회원·운영팀 질문 | 물량 구간 | 물량 구간 | 일치 |
| 비회원 질문 | 답변 알림 이메일 (선택) | 답변 알림 이메일 (선택) | 일치 |
| 비회원 질문 | 지역 | 지역 | 일치 — option을 label 밖으로 분리 |
| 비회원 질문 | 온도대 | 온도대 | 일치 — option을 label 밖으로 분리 |
| 관리자 로그인 (두 테스트) | 비밀번호 | 비밀번호 | 정상 로그인 초기 상태 일치, 기존 공통 로그인 폼 |
| 관리자 질문 수정 | 본문 | 본문 | 일치 |
| 업체 답변 | 답변 | 답변 | 일치 |

수정 후 라벨 대조표 불일치 **0건**(고유 라벨 10개). 수정 전 질문 폼의 지역·온도대는 option이 label 내부에 있었습니다. 이번 수정 범위의 추가 라벨인 업체 `질문`, 관리자 `제목·본문`, 숨김 `웹사이트`, 목록 필터 `업종·지역·온도대`도 명시적으로 연결했습니다. 제공된 지시와 테스트 사이 문구 충돌은 발견하지 못했습니다. 테스트 파일과 기대값은 변경하지 않았습니다.

#### role·name 및 상태·기타 문구 전체 대조

| 종류·단계 | 테스트 기대값 | 화면 구현 | 결과 |
| --- | --- | --- | --- |
| button / 질문 작성 (두 테스트) | 질문 접수 | 질문 접수 (처리 중: 접수 중입니다) | 일치 |
| status / 질문 접수 | 운영팀 확인 후 게시됩니다 | 접수되었습니다. 운영팀 확인 후 게시됩니다. | hasText 포함 조건 일치 |
| button / 로그인 (두 테스트) | 로그인 | 로그인 (처리 중: 확인 중…) | 일치 |
| button / 관리자 질문·답변 승인 | 수정 후 승인 | 수정 후 승인 | 일치 |
| button / 업체 질문 조회 | 공개 질문 불러오기 | 공개 질문 불러오기 | 일치 |
| button / 업체 답변 | 답변 접수 | 답변 접수 | exact 일치 |
| status / 업체 답변 접수 | 답변이 접수되었습니다 | 답변이 접수되었습니다. 운영팀 확인 후 게시됩니다. | hasText 포함 조건 일치 |
| button / 관리자 반려 | 반려 | 반려 | 일치 |
| button / 관리자 질문 내리기 | 내리기 | 내리기 | 일치 |
| link / 질문 목록 | 냉장 보관 전환 질문 | 저장된 질문 제목 | 일치 |
| link / 견적 요청 | 이 업체에 견적 요청 | 이 업체에 견적 요청 | 일치 |
| link / 관리자 메뉴 | 물류 문답 관리 | 물류 문답 관리 | 일치 |
| heading / 질문 상세·업체 상세 | 답변 0건 / 답변 1건 | 답변 {공개 답변 수}건 | 일치 |
| text / 빈 목록 | 아직 등록된 질문이 없습니다 | 아직 등록된 질문이 없습니다 | 일치 |
| text / 운영팀 작성 열기 | 운영팀 질문 작성 | 운영팀 질문 작성 | exact 일치 |
| text / 운영팀 작성자 안내 | 로지루프 운영팀이 상담에서 자주 받은 질문 | 로지루프 운영팀이 상담에서 자주 받은 질문 | 일치 |
| 관리자 행 상태 / 작성·승인·반려·내리기 | pending / published / rejected / archived | 상태: {row.state} | toContainText 포함 조건 일치 |

버튼·상태·링크·제목·기타 문구 대조 불일치 **0건**. 동적 질문 제목·답변 본문은 저장된 값을 렌더링합니다. 이메일·전화번호·토큰 비노출 및 404·리다이렉트 등 실행 결과는 이번 정적 대조만으로 재검증했다고 주장하지 않습니다.

- E2E는 지시대로 실행하지 않았습니다. orca 및 git 명령도 실행하지 않았습니다. 브랜치 변경·커밋은 똑똑키 담당입니다.
- 검증: `npm run check` 종료 코드 **0**. lint·typecheck·단위 테스트 **35파일 / 213개**·production build 통과. 로그: `/private/tmp/community-rework-2-check.log`.
- 다음 할 일: 똑똑키가 브라우저 E2E를 재검수하고 커밋합니다.

RESULT: 성공 — 폼 라벨 분리와 전체 문구 대조를 완료했고 npm run check가 통과했습니다.

Obsidian 기록: 기존 `11 Orca/logiloop/Codex 수동 작업 기록.md`에 추가하려고 작업 폴더 밖 쓰기 승인을 요청했으나 승인 시스템이 `Rejected("approval request failed")`로 거절했습니다. 볼트에는 저장하지 못했으며 작업 기록은 이 문서에 보존했습니다.
