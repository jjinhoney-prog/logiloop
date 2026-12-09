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

공개 조회는 필드 허용 목록을 사용하고 반환 객체도 다시 구성합니다. 이메일은 서버 DB에만 저장하며 관리자 클라이언트 props에도 전달하지 않습니다. 질문 제목·본문의 연락처 형태는 접수 단계에서 서버·화면 모두 차단하며, 남은 개인정보는 승인 전에 관리자가 검수합니다. 토큰은 기존 fragment 방식으로 읽고 POST 본문에만 넣습니다. 전용 화면·API는 no-referrer이며 응답은 no-store입니다. 질문 알림은 기존 Resend 내부 수신 주소만 사용하며 키가 없으면 생략하고 발송 실패가 접수를 취소하지 않습니다. 화주·업체 메일은 보내지 않습니다.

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

업체 소식·만료 처리, 회원 계정, 댓글·좋아요·쪽지, 외부 알림, 관계사 분류, 비용 비교 연결, 홈 수정은 포함하지 않습니다. 측정 이벤트는 아래 3차 보완에서 추가했습니다. 승인 담당자의 개인정보·광고 검수는 자동화하지 않습니다.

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


## 3차 보완 — 시범 운영 준비 (2026-12-09)

요청: TK-20261209-900dddaa52274373a5820f2fd664f94f. orca·git 명령, 커밋, 배포, 운영 DB 적용, 새 메일·메시지 생성은 하지 않았습니다. 기존 내부 접수 알림 경로는 유지하고 화주 알림은 추가하지 않았습니다.

### 1. 내 질문 확인 주소

접수 성공 응답에서만 32바이트 난수 토큰을 반환합니다. `011_community.sql`의 `access_hash`에는 SHA-256 해시만 저장합니다. 접수 화면에 확인 주소·복사 버튼·“이 주소를 저장해 두세요. 다시 보여 드리지 않습니다.”를 표시합니다.

주소는 `/community/mine#토큰`입니다. 쿼리 문자열 대신 fragment를 사용하여 HTTP 접근 로그와 Referer에 토큰이 들어가지 않게 했습니다. 클라이언트에서 읽은 토큰은 `/api/community/mine` POST 본문에만 넣으며, 앱 로그·측정 이벤트에는 넣지 않습니다. 페이지와 API에 `Referrer-Policy: no-referrer`, API에 `Cache-Control: no-store`, 페이지에 noindex/nofollow와 X-Robots-Tag를 설정했습니다. 사이트맵에는 추가하지 않습니다. 인프라에서 POST 본문 수집을 별도로 켜지 않는 운영 원칙도 필요합니다.

확인 화면은 검토 중·게시됨·반려됨과 공개 승인된 답변만 표시합니다. 내려진 질문(archived)은 반려됨으로 표시하고 공개 답변도 숨깁니다. 잘못된 토큰은 일반 오류만 반환합니다. 토큰 재발급·이메일 발송은 이번 범위가 아닙니다.

### 2. 질문 연락처 차단

`lib/community.ts`의 동일 검증을 질문 서버 저장과 화면 제출에서 호출합니다. 휴대전화·지역번호·인터넷 전화, 공백/점/하이픈, 이메일, 사업자등록번호(구분자 없는 10자리 포함), 전각 문자를 검사합니다. 이름·우회 표현 전체를 탐지하는 검수 도구는 아니므로 게시 전 운영팀 검수는 유지합니다.

거부 문구: “연락처는 적지 말아 주세요. 답변은 이 화면과 확인 주소로 보실 수 있습니다.”

**업체 답변에는 이 차단을 적용하지 않습니다. 업체 연락처는 공개 가능한 정보이며, 질문자의 개인정보 노출 방지와 목적이 다르기 때문입니다.** 답변 승인 절차는 유지합니다.

차단 사례 16개(각 사례 제목·내용 양쪽 검사), 허용 사례 14개: 면적 1,200평, 팔레트 300개, 2026-12-09, 영하 18도 등을 포함합니다.

### 3·5. 견적 연결과 지역 필터

게시판은 하나이며 목록 필터는 전체·강서/신항·김해·양산·창원/진해·부산 도심·그 밖의 지역입니다. 기존 저장값도 아래와 같이 분류합니다. 진해는 창원/진해에 포함합니다. 부산신항·웅동 등 경계 지역은 주소로 자동 재분류하지 않고 질문자가 고른 권역을 따릅니다. 울산·경남 기타는 그 밖의 지역입니다.

| 문답 입력값(기존 값 포함) | 목록 필터 | 견적 region | 견적 regionDetail |
| --- | --- | --- | --- |
| 강서/신항, 부산 강서구 | 강서/신항 | 부산 | 원래 선택값 |
| 김해 | 김해 | 경남 | 김해 |
| 양산 | 양산 | 경남 | 양산 |
| 창원/진해, 창원, 진해 | 창원/진해 | 경남 | 원래 선택값 |
| 부산 도심, 부산 | 부산 도심 | 부산 | 원래 선택값 |
| 울산 | 그 밖의 지역 | 울산 | 울산 |
| 경남 | 그 밖의 지역 | 경남 | 경남 |
| 그 밖의 지역, 기타, 미정 | 그 밖의 지역 | 아직 모름 | 원래 선택값 |

온도는 상온·냉장·냉동 그대로, 복합 → `복수 온도대 · 별도 확인`, 미정 → `아직 모름`으로 전달합니다. 모든 문답 지역×온도 조합을 `parseRequestContext`에 통과시키는 단위 테스트가 있습니다. 광역 지역을 특정할 수 없는 “그 밖의 지역”은 의도적으로 아직 모름으로 전달하고 원래 값을 상세 지역에 보존합니다.

링크에 `source=community&post=<id>&answer=<id>`를 넣습니다. 폼은 공개 답변·질문·대상 업체의 연결을 서버에서 확인해 “물류 문답 답변에서 옴: 업체명·질문 id”를 메모에 채웁니다. 접수 API에서도 같은 연결을 재검증해, 사용자가 메모를 수정해도 출처가 저장되도록 했습니다. 기존 관리자 견적 화면의 요청서 추가 요청/operations에 메모가 보입니다. E2E에 대상 업체 표시, 경남·냉장 체크, 김해 상세 지역, 출처 메모를 검증하도록 추가했습니다.

### 4. 측정

기존 `lib/funnel.ts` 허용 목록·구조화 로그 방식을 확장했습니다. `community_visit`, `question_started`, `community_quote_click`은 클라이언트 이벤트이며 `question_submitted`, `answer_submitted`는 실제 저장 성공 뒤 서버에서 기록합니다. 클라이언트 측 접수 성공 위조 이벤트는 거부합니다. 토큰·질문 내용·이메일·전체 URL은 로그에 넣지 않습니다. DNT/GPC·저장소 차단 시 측정을 생략합니다.

문답은 별도 30분 방문 ID를 사용하므로 홈 방문 분모에 섞이지 않습니다. `scripts/report-funnel.mts`가 사용하는 집계 함수에 `community: { visits, questionStarts, questionsSubmitted, answersSubmitted, quoteClicks }`를 추가했습니다. 문답은 지정 기간 안의 이벤트별 고유 방문 수(같은 방문의 재시도·반복 접수는 1), 기존 홈은 기존 방문 코호트 계산을 유지합니다.

## 기존 실패 분류

이번 조사에서 실제 읽은 이전 실행 로그:
- `/private/tmp/claude-501/s/837972565014/scratchpad/base-e2e.log` (12 failed / 99 passed / 3 skipped)
- `/private/tmp/claude-501/s/837972565014/scratchpad/base-admin.log` (6 failed / 24 passed)

이전 기준 커밋이 1ae5dae라는 정보는 요청에서 제공받았습니다. 이번에는 git으로 기준 커밋을 확인하거나 전환하지 않았습니다. 아래 실패 메시지는 위 로그에서 가져왔으며 현재 테스트·구현을 읽어 분류했습니다. 기존 화면·테스트는 수정하지 않았습니다.

분류는 요청한 두 범주로 작성합니다. **환경 2건 / 실제 동작 결함 의심 16건**. 두 번째 범주는 제품 결함 확정이 아니라 테스트 선택자·기대값이 현재 구현과 다른 경우를 포함합니다. 브라우저·키 부재로 18건 모두를 환경 문제로 돌리지 않았습니다.

| 실행 | 파일:줄 | 테스트 이름 | 실패 메시지 첫 줄 | 분류 및 근거 |
| --- | --- | --- | --- | --- |
| desktop | `tests/e2e/catalog-compare.spec.ts:29` | catalog filters › search is case-insensitive and clearable; area sort orders largest first | `Error: expect(locator).toHaveCount(expected) failed` | 실제 동작 결함 의심 — B2B 검색 후 `.catalog-card` 1개 기대/0개. 현재 업체는 PartnerRow와 CSS module로 렌더링하여 기존 선택자 불일치 가능성이 큼. 키 오류가 아님. |
| desktop | `tests/e2e/catalog-compare.spec.ts:100` | location · access › renders distances from /api/distance (mocked) and partner pages use their own title and accent | `Error: expect(locator).toBeVisible() failed` | 실제 동작 결함 의심 — mock 거리 검증 이후 `.detail-banner-partner`가 없음. 상세 화면 마크업/테스트 기대 불일치이며 외부 거리 API 실패가 아님. |
| desktop | `tests/e2e/catalog-compare.spec.ts:133` | routing › security headers and noindex are preserved | `Error: expect(locator).toHaveAttribute(expected) failed` | 실제 동작 결함 의심 — noindex/nofollow 기대에 index/follow 반환. app/layout.tsx가 공개 색인을 명시하므로 정책 변경과 오래된 테스트 기대값 대조 필요. |
| desktop | `tests/e2e/landing-flow.spec.ts:29` | catalog filters and partner services survive the request handoff | `Error: expect(locator).toHaveCount(expected) failed` | 실제 동작 결함 의심 — 피킹 선택 후 `.catalog-card` 1개 기대/0개. PartnerRow 전환에 따른 선택자 불일치 가능성. 실제 필터 오류인지는 외부 재실행 필요. |
| desktop | `tests/e2e/lease-review.spec.ts:3` | rent review starts from home and passes current lease conditions for review | `Error: locator.click: Test timeout of 30000ms exceeded.` | 실제 동작 결함 의심 — 홈의 “지금 내는 창고 임차료 검토” 링크를 찾지 못함. 홈 개편으로 진입 링크/문구가 달라진 것으로 의심, 네트워크 단계 이전 실패. |
| desktop | `tests/e2e/shell-a11y.spec.ts:45` | accessibility (axe) › no serious violations on /partners | `Error: expect(received).toEqual(expected) // deep equality` | 실제 동작 결함 의심 — axe `aria-prohibited-attr: 1`. 업체 목록에 role 없는 div의 aria-label이 있어 접근성 결함 의심. 외부 서비스 없음과 무관. |
| mobile | `tests/e2e/catalog-compare.spec.ts:29` | catalog filters › search is case-insensitive and clearable; area sort orders largest first | `Error: expect(locator).toHaveCount(expected) failed` | 실제 동작 결함 의심 — B2B 검색 후 `.catalog-card` 1개 기대/0개. 현재 업체는 PartnerRow와 CSS module로 렌더링하여 기존 선택자 불일치 가능성이 큼. 키 오류가 아님. |
| mobile | `tests/e2e/catalog-compare.spec.ts:100` | location · access › renders distances from /api/distance (mocked) and partner pages use their own title and accent | `Error: expect(locator).toBeVisible() failed` | 실제 동작 결함 의심 — mock 거리 검증 이후 `.detail-banner-partner`가 없음. 상세 화면 마크업/테스트 기대 불일치이며 외부 거리 API 실패가 아님. |
| mobile | `tests/e2e/catalog-compare.spec.ts:133` | routing › security headers and noindex are preserved | `Error: expect(locator).toHaveAttribute(expected) failed` | 실제 동작 결함 의심 — noindex/nofollow 기대에 index/follow 반환. app/layout.tsx가 공개 색인을 명시하므로 정책 변경과 오래된 테스트 기대값 대조 필요. |
| mobile | `tests/e2e/landing-flow.spec.ts:29` | catalog filters and partner services survive the request handoff | `Error: expect(locator).toHaveCount(expected) failed` | 실제 동작 결함 의심 — 피킹 선택 후 `.catalog-card` 1개 기대/0개. PartnerRow 전환에 따른 선택자 불일치 가능성. 실제 필터 오류인지는 외부 재실행 필요. |
| mobile | `tests/e2e/lease-review.spec.ts:3` | rent review starts from home and passes current lease conditions for review | `Error: locator.click: Test timeout of 30000ms exceeded.` | 실제 동작 결함 의심 — 홈의 “지금 내는 창고 임차료 검토” 링크를 찾지 못함. 홈 개편으로 진입 링크/문구가 달라진 것으로 의심, 네트워크 단계 이전 실패. |
| mobile | `tests/e2e/shell-a11y.spec.ts:45` | accessibility (axe) › no serious violations on /partners | `Error: expect(received).toEqual(expected) // deep equality` | 실제 동작 결함 의심 — axe `aria-prohibited-attr: 1`. 업체 목록에 role 없는 div의 aria-label이 있어 접근성 결함 의심. 외부 서비스 없음과 무관. |
| desktop | `tests/admin-e2e/modusign.spec.ts:3` | manual external status persists without native signatures or sending | `Error: apiRequestContext.post: connect ECONNREFUSED 127.0.0.1:3507` | 환경 탓 — 테스트 기본 mock DB 주소는 3507이나 관리자 설정은 3303 서버를 실행. 로컬 연결 거부로 시작조차 못함. 실제 모두싸인 키 부재가 원인은 아님. |
| desktop | `tests/admin-e2e/partners.spec.ts:5` | register → supplement two centers → admin review → rotate access, without public listing | `Error: expect(locator).toContainText(expected) failed` | 실제 동작 결함 의심 — `.data-table .status-tag`가 등록 준비 완료/미공개 2개에 일치하여 strict mode 실패. 저장 성공 문구 확인 후 실패하므로 테스트 선택자 결함 의심. |
| desktop | `tests/admin-e2e/proxy-quote.spec.ts:7` | late partner quote in its own format → admin standard entry → shipper report without the original | `Error: expect(locator).toBeVisible() failed` | 실제 동작 결함 의심 — “기한 3일 경과”를 찾지 못함. 테스트는 UTC 날짜로 3일 전을 만들고 앱은 KST 일수 계산(오전 0~9시 차이 가능). 날짜 경계/실제 카드 조회 재현 필요. |
| mobile | `tests/admin-e2e/modusign.spec.ts:3` | manual external status persists without native signatures or sending | `Error: apiRequestContext.post: connect ECONNREFUSED 127.0.0.1:3507` | 환경 탓 — 테스트 기본 mock DB 주소는 3507이나 관리자 설정은 3303 서버를 실행. 로컬 연결 거부로 시작조차 못함. 실제 모두싸인 키 부재가 원인은 아님. |
| mobile | `tests/admin-e2e/partners.spec.ts:5` | register → supplement two centers → admin review → rotate access, without public listing | `Error: expect(locator).toContainText(expected) failed` | 실제 동작 결함 의심 — `.data-table .status-tag`가 등록 준비 완료/미공개 2개에 일치하여 strict mode 실패. 저장 성공 문구 확인 후 실패하므로 테스트 선택자 결함 의심. |
| mobile | `tests/admin-e2e/proxy-quote.spec.ts:7` | late partner quote in its own format → admin standard entry → shipper report without the original | `Error: expect(locator).toBeVisible() failed` | 실제 동작 결함 의심 — “기한 3일 경과”를 찾지 못함. 테스트는 UTC 날짜로 3일 전을 만들고 앱은 KST 일수 계산(오전 0~9시 차이 가능). 날짜 경계/실제 카드 조회 재현 필요. |

### 이번 E2E 실행 제한

문답 E2E 실행을 시도했으나 테스트 DB 시작 단계에서 `Error: listen EPERM: operation not permitted 127.0.0.1:3303`으로 종료 코드 1. 테스트 본문은 실행되지 않았습니다. 샌드박스 밖 재실행 요청은 승인 시스템의 `Rejected("approval request failed")`로 거절되었습니다. 로그: `/private/tmp/community-rework-3-e2e.log`. 위 18건은 이번 재현 결과가 아닌 이전 로그와 코드 대조 결과입니다. 똑똑키가 밖에서 문답 E2E와 전체 E2E를 실행해야 합니다.

### 최종 검증·인계

| 항목 | 완료 여부 |
| --- | --- |
| 1. 내 질문 확인 주소 | 구현 완료: 해시 저장·복사·상태·승인 답변·비공개 정책 |
| 2. 연락처 자동 차단 | 완료: 차단 16개/허용 14개 테스트 통과 |
| 3. 견적 연결 | 구현 완료: 허용 값 대응·출처 저장·E2E 추가 |
| 4. 이벤트 | 완료: 5종·기존 홈 유지·보고 CLI 확인 |
| 5. 지역 필터 | 완료: 6개 권역+전체·경계 지역 정책 기록 |
| 6. 기존 실패 조사 | 완료: 18행 표, 환경 2건/결함 의심 16건; 수정 없음 |

- 최종 `npm run check`: 종료 코드 **0**, lint·typecheck·36파일/249개 단위 테스트·production build 통과. 로그: `/private/tmp/community-rework-3-check.log`.
- `node --experimental-strip-types scripts/report-funnel.mts /private/tmp/community-funnel-fixture.jsonl`: 종료 코드 0. 문답 5항목 각각 1, 홈 방문 1·견적 접수 0으로 기존 구조와 추가 구조를 함께 출력.
- 복합 온도대 허용 문자열에 포함된 “ · ”가 기존 다중 선택 컴포넌트에서 분리되던 부분도 보완했습니다. 복합 온도대 체크 유지 E2E를 추가했습니다.
- 브라우저 E2E 실행·검수는 포트 권한 차단으로 미완료입니다. 다음 단계는 똑똑키의 샌드박스 밖 E2E, 커밋 및 별도 승인 후 SQL 적용입니다.

### 이번에 고친·새 파일 목록

신규 6개:
- `app/api/community/mine/route.ts`
- `app/community/mine/page.tsx`
- `app/community/layout.tsx`
- `components/community/my-question.tsx`
- `components/community/analytics.tsx`
- `tests/unit/community-contact.test.ts`

수정 23개:
- `lib/community.ts`
- `lib/community-store.ts`
- `lib/funnel.ts`
- `lib/funnel-client.ts`
- `lib/funnel-report.ts`
- `app/api/community/route.ts`
- `app/api/community/answer/route.ts`
- `app/api/inquiry/route.ts`
- `app/community/page.tsx`
- `app/community/[id]/page.tsx`
- `app/quote/request/page.tsx`
- `components/community/question-form.tsx`
- `components/community/partner-answers.tsx`
- `components/quotes/shipper-request.tsx`
- `next.config.ts`
- `supabase/011_community.sql`
- `tests/unit/community-flow.test.ts`
- `tests/unit/community-route.test.ts`
- `tests/unit/funnel.test.ts`
- `tests/unit/inquiry-route.test.ts`
- `tests/unit/listing-seo.test.ts`
- `tests/admin-e2e/community.spec.ts`
- `docs/community.md`

Obsidian 기록: 기존 수동 기록에 추가할 내용을 준비했으나 작업 폴더 밖 쓰기 승인이 `Rejected("approval request failed")`로 거절되어 볼트에는 저장하지 못했습니다. 본 문서에 작업 결과를 보존했습니다.

RESULT: 부분성공 — 1~6 구현·조사와 check는 완료했으나 권한 차단으로 브라우저 E2E는 미검증입니다.


## 기존 실패 정리

### 4차 배포 전 정리 — TK-20261209-900dddaa52274373a5820f2fd664f94f (2026-12-09)

확인한 작업 기준: `feat/community`, HEAD `b2d16c7`. Git은 status·log·show·diff·branch 조회만 사용했고 쓰기·커밋·orca 명령·외부 발송·운영 DB·배포는 하지 않았습니다. 아래 18건은 기존 실패에 대한 코드 수정 내역이며, 이번 브라우저 통과 결과가 아닙니다.

### 숨긴 채 배포

- `COMMUNITY_PUBLIC === '1'`일 때만 문답 내비게이션, 문답 사이트맵 주소, 업체 상세 답변 영역을 표시하고 목록·상세 색인을 허용합니다.
- 기본값·빈 값·`0`·`true` 등 그 외 값에서는 모두 숨깁니다. `/community` 하위는 공통 레이아웃의 noindex를 상속하며 직접 URL 열람·질문 접수·업체 답변·관리자는 유지합니다. 숨김은 접근 통제 기능이 아닙니다.
- `/community/mine`은 공개 스위치와 무관하게 noindex/nofollow·no-referrer를 유지하고 사이트맵에서 제외합니다.
- 환경변수는 서버에서 읽고 내비게이션에는 불리언 props만 전달합니다. `.env.example`·README 표에 추가했으며 **환경변수 변경 후 재배포**합니다(정적 페이지의 공통 내비게이션도 같은 상태 반영).
- 일반·관리자·benchmark Playwright 앱 webServer env에 `COMMUNITY_PUBLIC=1`을 지정했습니다. 기존 서버를 재사용할 경우 환경이 다를 수 있으므로 외부 검수에서는 기존 서버를 종료한 뒤 실행합니다.
- 단위 테스트에서 미설정·빈 값·`0`·`true`·`1` 각각의 메뉴 필터, 목록·상세·접수 메타데이터 상속, 내 질문 비공개 정책, 사이트맵, 업체 상세 답변 렌더링을 확인합니다. 기존 API·권한·승인 테스트도 유지합니다.

### 건별 처리 (기존 18건)

| 실행 | 기존 실패 | 처리 구분 | 실제 수정·유지한 검증 |
| --- | --- | --- | --- |
| desktop | catalog-compare:29 검색·정렬 | 테스트 수정 | 업체 article 역할로 변경. b2b/B2B 모두 같은 업체 1건, 검색 초기화 후 3건·빈 검색어, 창고 면적 내림차순의 첫 업체 검증 유지 |
| desktop | catalog-compare:100 업체 상세 | 테스트 수정 | 조건부 배너 대신 업체 identity 영역과 정확한 h1 검증. mock 거리·분·조회 불가·운영 거점 제목 검증 유지 |
| desktop | catalog-compare:133 noindex | 테스트 수정 | 홈 index/follow 및 현재 홈 title로 변경. 보안 헤더 검증 유지. 아래 Git 근거 참조 |
| desktop | landing-flow:29 필터 전달 | 테스트 수정 | 피킹 결과 1건·업체명 확인 후 냉장 필터. 현재 ‘요구조건 알려주기’ → 견적 요청 경로·온도 체크·필요 업무·메모 확인. mock 접수 payload까지 냉장·피킹 유지 검증 추가 |
| desktop | lease-review:3 홈 진입 | 테스트 수정 | 의도된 홈 개편 확인 후 `/consultation?situation=rent-review` 진입. 임차료·관리비·면적·지역·VAT·되돌아가 수정·최종 접수 값 검증 유지. 홈 수정 없음 |
| desktop | shell-a11y:45 /partners | 화면 수정 | 검색 조건 div와 제공 서비스 div에 role=group 부여. aria-label을 허용하는 의미 있는 그룹으로 수정. axe 기대값 완화 없음 |
| mobile | catalog-compare:29 검색·정렬 | 테스트 수정 | desktop과 동일한 검색 대소문자·초기화·정렬 검증 |
| mobile | catalog-compare:100 업체 상세 | 테스트 수정 | desktop과 동일한 업체 제목·identity·거리 검증 |
| mobile | catalog-compare:133 noindex | 테스트 수정 | desktop과 동일한 공개 색인·홈 title·보안 헤더 검증 |
| mobile | landing-flow:29 필터 전달 | 테스트 수정 | desktop과 동일한 필터 → 견적 화면 → 접수 payload 검증 |
| mobile | lease-review:3 홈 진입 | 테스트 수정 | 현재 상담 경로로 진입, 기존 임차 조건 흐름 전체 유지 |
| mobile | shell-a11y:45 /partners | 화면 수정 | 동일한 두 div의 접근성 수정, 모바일 axe 검증 유지 |
| desktop | modusign:3 DB 연결 | 테스트 설정 수정 | 기본 mock DB 3507 → 관리자 webServer와 같은 3303. 수동 상태 저장·새로고침·자체 서명 미생성 검증 유지 |
| desktop | partners:5 status-tag strict | 테스트 수정 | 등록한 회사의 단일 행으로 한정, 검토 상태와 공개 상태 두 태그를 정확히 `[등록 준비 완료, 미공개]`로 검증. 센터 보완·검토·링크 교체·구 링크 401·새 링크·비공개 검증 유지 |
| desktop | proxy-quote:7 기한 3일 경과 | 테스트 수정 | 앱 KST 계산은 올바름. 과거 기한·미래 유효기간 fixture를 KST 달력 날짜로 생성. 3일 경과 기대값 유지 |
| mobile | modusign:3 DB 연결 | 테스트 설정 수정 | 동일한 mock DB 3303 정합성 수정 |
| mobile | partners:5 status-tag strict | 테스트 수정 | 동일한 단일 업체 행·두 상태 및 전체 등록·보완·링크 교체 검증 |
| mobile | proxy-quote:7 기한 3일 경과 | 테스트 수정 | 동일한 KST fixture 수정, 기한 후 업체 회신 테스트의 날짜도 일관되게 수정 |

### 정책·날짜 판단 근거

- 공개 색인: `git log -S 'index: true' -- app/layout.tsx` 및 `git show 5696a3c -- app/layout.tsx` 확인. 2026-11-03 커밋에서 Google·Naver 인증과 metadataBase를 추가하면서 robots를 false/false → true/true로 명시적으로 바꿨습니다. 공개 검색 전환으로 판단하여 테스트만 맞췄습니다. 예시 매물 자체의 noindex 정책은 기존 단위 테스트로 유지합니다.
- 홈 진입: `git show 759e5f1 -- components/home/home.tsx`에서 전국 매칭 목적의 홈 개편과 함께 ‘지금 내는 창고 임차료 검토’ 링크가 제거된 diff를 확인했습니다. 현재 상담의 rent-review 경로는 살아 있으므로 테스트 진입만 변경했습니다. 홈 수정이나 링크 복원은 하지 않았습니다.
- 날짜: `lib/quotes.ts`의 `daysUntilDeadline`은 `now + 9시간`을 날짜로 변환한 뒤 기한과 일수 차이를 구합니다. 기존 테스트는 UTC 날짜에서 3일을 빼므로 KST 00~09시에 하루 더 경과한 것으로 계산될 수 있습니다. 앱 계산은 유지하고 fixture를 같은 KST 기준으로 변경했습니다. 기존 단위 테스트에도 KST 01시 경계 검증이 있습니다.

### 검증·인계

| 검증 | 실제 결과 |
| --- | --- |
| `npm run check` | 종료 0. lint·typecheck·37파일/254개 단위 테스트·production build 통과. `/private/tmp/community-rework-4-check.log` |
| 일반 E2E (catalog-compare·landing-flow·lease-review·shell-a11y) | 종료 1. 웹서버 `listen EPERM 0.0.0.0:3200`으로 테스트 본문 실행 전 차단. `/private/tmp/community-rework-4-e2e.log` |
| 관리자 E2E (modusign·등록/보완·기한 경과) | 종료 1. mock DB `listen EPERM 127.0.0.1:3303`으로 테스트 본문 실행 전 차단. `/private/tmp/community-rework-4-e2e-admin.log` |
| `git diff --check` | 통과 |

다음 할 일: 똑똑키가 샌드박스 밖에서 일반·관리자 E2E 전체와 문답 운영 흐름을 검수하고 커밋합니다. 배포 기본값은 `COMMUNITY_PUBLIC=0` 또는 미설정이며 공개 전환은 `1`로 변경 후 재배포합니다. 이번 실행만으로 기존 18건의 브라우저 통과를 확정하지 않습니다.

Obsidian 기록: 기존 logiloop 수동 기록에 추가할 내용을 준비했으나 작업 폴더 밖 쓰기 승인 요청이 `Rejected("approval request failed")`로 거절되었습니다. 볼트 저장은 미완료이며 이번 작업 기록은 본 문서에 보존했습니다.

RESULT: 부분성공 — 공개 스위치·기존 18건 수정 및 check는 완료했으나 샌드박스 포트 차단으로 E2E는 외부 재검증이 필요합니다.

## 2차 — 레퍼런스 장치 전체 구현 (2026-12-09)

요청: TK-20261209-900dddaa52274373a5820f2fd664f94f. 위의 과거 “2차로 남긴 것” 중 이번 지시의 기능은 아래 구현으로 대체합니다. git 쓰기·Orca 명령·외부 발송·운영 DB 적용·배포는 하지 않았습니다. 커밋은 똑똑키 담당입니다.

### 기능별 완료 여부

| 기능 | 구현 상태 | 내용 |
| --- | --- | --- |
| 물류 네트워크 | 완료 | `/network`, 공개 partner 매물 중 예시 제외. 기존 partner-row와 공통 로고 URL 결정 함수, 이미지 오류 fallback. 서비스·온도대 분류, 6개 권역·분류·온도 필터, 답변 수·평균 시간·최신 소식 1줄, 업체 상세 연결 |
| 답변자 카드·인증 | 완료 | 답변 위 업체 로고·이름·등록 업체·분류·권역 뱃지. 질문 작성/관리자 수정에서 원하는 답변자 선택, 질문 목록·상세 표시 |
| 주제 태그 | 완료 | 지정 15개 중 최대 3개, 중복·임의 값 서버 검증. 작성/수정 및 목록·상세 링크. `/community/tag/[slug]`, 없는 태그·공개 질문 0건은 404 |
| 업체 소식 | 완료 | 기존 fragment 업체 토큰으로 전용 화면에서 접수, 관리자 revision 검사 후 승인/반려. 300자·종류·권역·온도·가능 시점. 공개 후 30일 만료를 조회 시 적용, 업체 비공개 시 제외. 사업자 전화·이메일 허용, 010 및 전각 표기 차단 |
| 비즈프로필·응답 지표 | 완료 | 업체 상세 최근 소식·답변한 질문 제목 링크·답변 수·평균 첫 답변 시간. 별점·순위 없음 |
| 공유·물류 카톡방 | 완료 | 질문·답변·네트워크 업체 카드에서 Web Share, 미지원 시 링크 복사. 카카오 SDK 없음. 관리자 권역별 URL 저장/교체/빈 값 삭제, 정확한 https open.kakao.com 호스트 검사. 설정한 권역만 문답·네트워크 버튼 표시 |
| 저장하기 | 완료 | 질문·업체 식별 경로만 localStorage에 최대 500건 저장. `/community/saved`는 현재 공개 질문·업체와 대조하여 표시. 로그인·서버 저장 없음, 다른 탭의 변경도 동기화 |
| 측정 | 완료 | 기존 funnel 허용 목록·클라이언트·서버 접수 이벤트·리포트에 network_visit, partner_post_submitted, share_click, save_click, kakao_room_click 추가. 토큰·내용·연락처 기록 없음 |
| 공개 스위치 | 완료 | `COMMUNITY_PUBLIC=1`에서 네트워크·새 탭/메뉴·카톡방 버튼 노출, 네트워크·사용 중인 태그만 사이트맵 포함. 꺼짐 시 메뉴/사이트맵 제외·noindex. 기존 직접 주소 시범 검수 방식 유지. saved는 항상 noindex, 업체 상세 커뮤니티 섹션은 스위치 꺼짐 시 숨김 |
| 모바일 | 구현 완료·브라우저 검수 필요 | 기존 CSS 토큰·button/button-yellow/button-outline·community-badge 사용. 네트워크 반응형 grid, 뱃지 줄바꿈, 로고 크기 제한, 본문 긴 문자열 줄바꿈 |

평균 시간 산식: 업체별 각 질문의 `첫 공개 답변 시각 − 질문 공개 시각`의 합 / 유효한 서로 다른 질문 수 / 3,600,000 = 시간. 유효한 질문 3건 이상일 때만 표시합니다. 후속 답변으로 평균을 중복 계산하지 않으며, 최초 공개 시각은 관리자 수정·반려/재승인 시 보존합니다. 1시간 미만은 별도 문구, 나머지는 시간 단위 반올림입니다. 소식 재승인도 최초 공개일 기준 30일을 유지하며 자동 DB 삭제는 하지 않습니다.

### 새 파일·수정 범위

- 새 화면/API: `app/network/page.tsx`, `app/community/tag/[slug]/page.tsx`, `app/community/saved/page.tsx`, `app/api/community/partner-post/route.ts`.
- 새 로직: `lib/community-phase2.ts`, `lib/partner-post-store.ts`, `lib/partner-logo.ts`.
- 새 컴포넌트: `components/community/cards.tsx`, `interactions.tsx`, `topic-fields.tsx`, `partner-logo.tsx`, `news-fields.tsx`, `partner-news.tsx`, `phase2-admin.tsx`.
- 새 테스트: `tests/unit/community-phase2.test.ts`, `tests/unit/community-tags.test.ts`.
- 수정: 기존 질문 DTO·저장·관리자 승인, 문답 작성/목록/상세, 업체 전용 화면·업체 상세·partner-row, 내비·사이트맵·CSS, funnel 3개 파일, 기존 단위 테스트 및 `tests/admin-e2e/community.spec.ts`, `tests/admin-e2e/mock-db.mjs`.

### SQL

`supabase/012_community_phase2.sql`만 작성했고 실행하지 않았습니다. 011 이후 별도 승인된 운영 반영에서 실행합니다. 질문 `tags text[] default '{}'`, `wanted_responder text default ''`; 새 `partner_posts`, `community_rooms`; FK·길이·상태 제약·공개 조회 인덱스; 세 표 RLS on, anon/authenticated revoke, service_role grant. create/add/index 모두 if not exists로 재실행 가능합니다. mock DB도 새 표·질문 기본값·카톡방 upsert/delete를 지원합니다.

### 검증 결과

| 검증 | 실제 결과 |
| --- | --- |
| 최종 `npm run check` | 종료 0. lint·typecheck·단위 테스트 **39파일 / 261개**·production build 통과. 로그 `/private/tmp/phase2-check.log` |
| 단위 테스트 | 태그 허용 목록·3개/중복 검증, 0건 404, 원하는 답변자, 질문별 첫 답변 평균·표시 기준, 카톡 URL 우회 거부, 010/전각 차단·사업자 연락 허용, 정확한 만료 경계, 소식 토큰→승인→공개 DTO·revision 충돌·업체 비공개 제외, 방 생성/교체/삭제, 스위치 메뉴/사이트맵/noindex 검증 |
| E2E 확장 | 태그 질문→승인→태그 페이지, 원하는 답변자, 질문 저장/해제→saved, 업체 소식 작성→승인→문답/네트워크/상세, 카톡 URL 저장→버튼, 업체 저장→saved 추가. 기존 개인정보·질문/답변 승인·내리기 검증 유지 |
| `npm run e2e:admin -- community.spec.ts` | 종료 1. `listen EPERM 127.0.0.1:3303`으로 mock DB 시작 전 차단. 테스트 본문 미실행. 로그 `/private/tmp/phase2-e2e.log` |
| E2E 샌드박스 밖 재실행 | 자동 승인 검토가 `Rejected("approval request failed")`로 거절. 실행되지 않음 |
| `git diff --check` | 통과. git 조회만 수행, git 쓰기 없음 |

다음 할 일: 똑똑키가 로컬 포트·브라우저 실행 가능한 환경에서 문답 E2E 데스크톱/모바일 및 모바일 화면을 검수하고 커밋합니다. 운영 SQL 적용·공개 전환·배포는 별도 승인 범위입니다. 이 문서의 “완료”는 구현 완료이며 브라우저 통과를 뜻하지 않습니다.

Obsidian: 시작 시 홈·분류 기준·기존 logiloop 수동 기록을 읽었습니다. 결과를 기존 노트에 추가하는 작업 폴더 밖 쓰기 요청은 자동 승인 검토가 `Rejected("approval request failed")`로 거절하여 저장하지 못했습니다. 기록은 이 문서에 보존했습니다.

RESULT: 부분성공 — 2차 기능 구현과 check(261개 테스트)는 완료했으나 샌드박스 포트·승인 제한으로 브라우저 E2E 및 Obsidian 저장은 미완료입니다.

## 3차 — 운영팀 답변 + UI/UX 개선 + 즉시 반응 (2026-12-09)

요청: TK-20261209-900dddaa52274373a5820f2fd664f94f. 이번 실행에서는 git 명령·orca 명령·외부 발송·운영 DB 적용·배포를 하지 않았습니다. 아래 완료는 코드 구현과 명시된 자동 검사 기준이며, 브라우저 검수는 차단되어 미확인입니다.

### 운영팀 답변

- `supabase/013_operator_answers.sql`: 기존 답변의 author 기본값 partner, NOT NULL·허용 값 제약, inquiry_id/listing_id의 NOT NULL 해제, partner의 두 연결 필수 및 operator의 listing_id NULL 제약. 트랜잭션 안에서 명명된 제약을 재생성하여 재실행 가능. **SQL 파일만 작성했으며 DB에서 실행·재실행 검증하지 않았습니다.** 기존 011/012 이후 적용해야 새 author 조회가 가능합니다.
- `createOperatorAnswer(post_id, content)`는 저장 함수 내부와 server action에서 `assertAdmin`을 확인합니다. 공개 질문만 선택할 수 있고 내용 길이를 검증한 뒤 published로 저장합니다. 공개 조회는 operator일 때 업체 조회를 생략하고 허용 필드만 반환합니다. 관리자 재승인도 업체 연결을 요구하지 않습니다.
- 공개 질문마다 운영팀 답변 textarea·게시 버튼을 추가했습니다. 공개 상세에서 ‘로지루프 운영팀’·‘운영팀 답변’ 배지·로고 자리의 로지루프 문자로 구분합니다. 내 질문 화면도 운영팀 배지를 표시합니다.
- 목록·상세 전체 답변 수에는 운영팀을 포함합니다. 업체 상세 답변 목록·건수와 평균 첫 답변 시간에서는 제외합니다. 견적 출처 검증도 업체 연결이 있는 답변만 허용하며 `/partners/null` 같은 구조화 데이터 링크를 생성하지 않습니다.
- mock DB에 author 기본값과 작성자별 연결 제약을 반영했습니다.

### UI/UX

| 우선순위 | 구현 |
| --- | --- |
| P0 상세 연결 | 상단 ‘← 문답 목록’, 등록 업체 답변이 없을 때 빈 상태 문구, 답변 유무와 무관한 ‘조건 맞는 업체’ 영역. networkPartners의 공개·비예시 업체에서 질문 지역·온도 조건이 맞는 최대 3곳과 개별 견적 링크. 일치 업체가 없으면 부재 안내와 조건을 채운 ‘비슷한 조건으로 견적 요청’ 유지. 업체 답변 안내는 작은 details로 이동 |
| P1 모바일 | 640px 이하 필터를 ‘필터 (적용 n)’ details로 접음. 탭은 한 줄 가로 스크롤. community 하위 경로는 비교 도크를 숨기고 하단 CTA를 ‘질문하기’ 하나로 구성 |
| P1 질문 카드 | 제목 stretched link로 전체 클릭, 보조 태그·저장·공유는 독립 클릭 유지. 운영팀 질문 안내는 목록 위 한 줄. 답변 대기/답변 n 칩, 기존 온도 temp-chip 토큰, 작성 날짜, compact 공유·저장, 카드 여백 축소 |
| P2 필터 | 식품·수산·자동차/기계부품·전자부품·유통/이커머스·기타 고정 분류와 포함 단어 매칭. 검색어는 제목·본문, 정렬은 최신/답변 대기 먼저. router.replace + useTransition으로 변경 즉시 반영, 결과 n건·초기화, noscript 제출 버튼 유지 |
| P2 일관성 | community/network가 CommunityNav 공유. 공개 스위치를 유지하며 3개 주 탭과 별도 저장·화주 요청 보조 링크. network도 PageHeading 사용, grid 카드 margin 0, 태그 터치 높이 32px 이상 |

추천은 `partnerRegions`의 기존 권역 분류와 온도 포함 여부로 판단합니다. 질문 온도가 미정이면 온도를 제한하지 않고, 복합이면 업체가 복합으로 표시되거나 두 개 이상 온도대를 명시한 경우만 매칭합니다. 미공개·예시 업체를 추천하지 않고, 응답 시간 약속은 추가하지 않았습니다. 새 색은 추가하지 않았습니다.

### React·성능·입력 보존

- 질문 및 운영팀 답변 폼은 React form action과 자식 `useFormStatus` 버튼을 사용하여 ‘보내는 중’과 disabled를 표시합니다. 실패한 제출에서 native reset을 막아 입력을 보존하고 성공 시 초기화합니다. 기존 관리자 승인 버튼도 ‘저장 중’ 표시와 disabled, 오류 안내를 적용했습니다.
- 저장 토글은 화면 상태를 먼저 변경하고 localStorage 실패 시 실제 저장 상태로 되돌립니다. 공유·저장은 기존 클라이언트 기능을 유지합니다.
- 독립 조회는 publicAnswers 내부, 목록·상세·네트워크·관리자·업체 상세에서 Promise.all로 병렬 처리했습니다. 필터 클라이언트에는 6개 문자열만 전달하고 공개/관리자 데이터는 기존 허용 필드 투영을 유지했습니다.
- 관리자 운영팀 질문 작성 폼은 details를 열 때 dynamic import로 로드합니다. 입력 변경은 즉시 반영하고 목록 전환만 transition으로 처리합니다. 필터 적용 개수는 별도 상태 없이 계산합니다.
- 적용 규칙: vercel-react-best-practices의 async-parallel, server-serialization, rerender-transitions/functional-setstate/derived-state-no-effect, bundle-dynamic-imports. 설치된 Next.js forms 가이드를 확인했습니다.
- impeccable context 및 기존 CSS/컴포넌트를 기준으로 좁은 개선 범위를 유지했습니다. 기계 검출 결과 6건은 기존 globals.css의 범위 밖 장식 경고였으며 신규 영역 경고는 없었습니다. 로그 `/private/tmp/community-phase3-design.json`. 검출 결과는 실제 화면 품질 검증을 대체하지 않습니다.

### 검증·미완료

| 검증 | 실제 결과 |
| --- | --- |
| 최종 `npm run check` | 종료 **0**. lint·typecheck·단위 테스트 **40파일 / 271개**·production build 통과. 로그 `/private/tmp/community-phase3-check.log` |
| 신규 단위 검증 | 관리자 거부·미공개 질문 거부·빈 내용 거부·운영팀 생성 즉시 공개·업체 조회 생략·재승인·질문 내리기 후 숨김, 업종 포함 단어 분류, 제목/본문 검색·결합 필터·최신/대기 정렬, 전체 답변 수와 업체 통계 분리·구조화 데이터 링크 |
| 신규 E2E | `tests/admin-e2e/community-phase3.spec.ts`: 0건 상세 추천/견적 링크 → 관리자 운영팀 답변 → 공개 표시/전체 건수 → 업체 통계 제외 → 필터 즉시 결과/검색/초기화/저장. 데스크톱·모바일 스크린샷과 가로 넘침 검사 포함 |
| E2E 실행 | `PLAYWRIGHT_BROWSERS_PATH="$PWD/node_modules/.cache/ms-playwright" npm run e2e:admin -- community-phase3.spec.ts community.spec.ts` 종료 **1**. mock 서버 `listen EPERM 127.0.0.1:3303`, 테스트 본문 미실행. 로그 `/private/tmp/community-phase3-e2e.log` |
| 샌드박스 밖 E2E | 자동 승인 시스템이 `Rejected("approval request failed")`로 거절하여 실행되지 않음. 브라우저 화면 검수·스크린샷도 미완료 |
| Obsidian 기록 | 홈·분류 기준·기존 logiloop 수동 노트를 읽고 추가 기록을 준비했으나, 작업 폴더 밖 쓰기 승인 요청이 같은 `approval request failed`로 거절됨. 저장하지 못했으며 본 문서에 결과 보존 |

다음 할 일: 포트·Chromium 실행 가능한 환경에서 위 기존/신규 문답 E2E를 데스크톱·모바일로 실행하고, 접힌 필터·카드 클릭/보조 버튼·0건 상세·운영팀 답변 화면을 검수합니다. SQL 운영 반영·커밋·배포는 이번 실행에 포함하지 않았습니다.

RESULT: 부분성공 — 3차 구현과 check(40파일·271개 테스트)는 통과했으나 샌드박스 포트 차단 및 승인 실패로 브라우저 E2E·화면 검수·Obsidian 저장은 미완료입니다.

## 4차 — 인사이트·소식 글 (2026-12-10)

요청: TK-20261209-900dddaa52274373a5820f2fd664f94f. 운영팀이 출처 있는 물류 인사이트·네트워크 소식·실무 팁을 등록하는 경로를 추가했습니다. 홈(`/`)은 수정하지 않았습니다. orca·git 쓰기·외부 발송·운영 DB 적용·배포는 실행하지 않았습니다.

### 구현

- `supabase/014_community_insights.sql`: 트랜잭션 안에서 kind 제약을 question/insight로 교체하고 summary·sources·insight_type·related_listing_id FK를 추가합니다. 재실행 가능한 ADD COLUMN IF NOT EXISTS와 제약 교체를 사용합니다. 인사이트 작성자·본문 길이·요약 길이·종류·최소 출처 수 제약도 추가했습니다. SQL은 파일만 작성했으며 실제 PostgreSQL 실행 검증은 하지 않았습니다. mock DB에도 필드 기본값·kind·인사이트 제약·관련 업체 존재 검사를 반영했습니다.
- `lib/community-insights.ts`: 운영팀만 허용, 본문 300~3000자, 요약 120자 이내, 지정 종류, 기존 태그 최대 3개, 이름 있는 HTTPS 출처 최소 1개. 전각 숫자를 포함해 숫자 있는 무출처 본문을 거부합니다. 모든 인사이트에 출처가 필수이므로 네트워크 소식도 관련 업체만으로 출처를 생략할 수 없습니다.
- 관리자 폼과 CLI는 `lib/community-insight-publish.ts`의 공통 검증·저장을 사용합니다. 관련 업체가 있으면 공개된 partner인지 확인합니다. 즉시 published, author operator, published_at 현재 시각으로 저장하고 최근 30일의 같은 제목을 거부합니다. 제목 중복 검사는 조회 후 insert 방식이므로 루틴은 직렬로 실행해야 합니다. 동시에 같은 제목을 보내는 별도 프로세스 사이의 원자적 중복 차단은 포함하지 않습니다.
- `/community?tab=insights`: CommunityNav 탭, 종류 칩·제목·2줄 요약·날짜·출처 이름 카드. 기본 질문 탭 상단에 최신 1건 한 줄 말줄임 배너를 표시합니다. 기존 community-page 및 640px 이하 탭 규칙을 유지했습니다.
- `/community/[id]`: 인사이트는 질문 답변 영역 대신 본문·출처 목록(`rel="noopener nofollow"`)·공개 관련 업체 PartnerIdentity·견적 링크·같은 태그 질문 최대 3개를 표시합니다. 관련 업체가 비공개로 전환되면 카드와 견적 target에서 제외합니다. Article 구조화 데이터에 headline·datePublished·운영팀 author·로지루프 publisher를 넣습니다.
- 질문 조회·답변·업체 통계와 인사이트 조회는 분리했습니다. 사이트맵은 기존 COMMUNITY_PUBLIC 스위치 아래 공개 인사이트 상세를 포함하며 내린 글은 제외합니다.
- `/admin/community`: 제목·요약·본문·종류·태그·여러 줄 출처·관련 업체 폼을 추가했습니다. 서버 관리자 권한 검사, 제출 중 비활성화, 실패 입력 보존을 적용했습니다. 기존 moderate의 revision 검사·내리기가 인사이트에도 동작하며 재승인 시 인사이트 규칙을 다시 검사합니다. 인사이트에 운영팀 답변 폼은 표시하지 않습니다.
- 측정: insight_view·insight_quote_click을 기존 커뮤니티 방문 식별자·개인정보 수집 제한 안에서 기록하고 집계 함수에 추가했습니다.
- 적용 가이드: vercel-react-best-practices의 병렬 조회·서버 권한 검사·허용 필드 직렬화, 설치된 Next.js 16.3.7의 forms/page 문서.

### 게시 루틴

Node에서 TypeScript 제거 기능을 지원하는 버전을 사용합니다. 이 환경의 Node v26.10.0에서 import 및 인자 누락 실패 처리를 확인했습니다.

```sh
node --env-file=<env> --experimental-strip-types scripts/post-insight.mts <json파일>
```

환경 변수는 SUPABASE_URL·SUPABASE_SERVICE_ROLE_KEY입니다. JSON은 `{title,summary,content,insight_type,tags,sources:[{name,url}],related_listing_id?}` 형식이며 실제 본문은 300~3000자여야 합니다. 성공 시 `{id,url:"https://logiloop.vercel.app/community/<id>"}`를 출력합니다. 실패는 사유와 exit 1입니다. service-role 키는 서버 루틴에만 보관하며 결과·문서·클라이언트에 출력하지 않습니다. 이번 작업에서 게시 스크립트로 운영 글을 작성하지 않았습니다.

### 검증

| 항목 | 실제 결과 |
| --- | --- |
| 최종 `npm run check` | 종료 **0**. lint·typecheck·단위 **41파일 / 281개**·production build 통과. 기존 app/network/page.tsx unused import 경고 3개 유지. 로그 `/private/tmp/community-phase4-check.log` |
| 신규 단위 | 작성자·본문/요약 경계·종류·태그·HTTPS·출처 필수·숫자 검사·출처 여러 줄 파싱·30일 중복 경계·Article·관리자 거부·공개 저장·질문 조회 분리·수정 검증·내리기·사이트맵 포함 |
| CLI 진입 | `node --experimental-strip-types scripts/post-insight.mts`가 server-only 오류 없이 사용법 출력, 인자 누락으로 예상한 exit **1**. DB 연결·게시 없음 |
| 신규 E2E | `tests/admin-e2e/community-insights.spec.ts`: 관리자 게시 → 배너·탭·상세·출처·업체 카드·관련 질문·Article·이벤트·사이트맵 → 내리기. desktop/mobile 가로 넘침 검사·스크린샷 포함 |
| E2E 실행 | `PLAYWRIGHT_BROWSERS_PATH="$PWD/node_modules/.cache/ms-playwright" npm run e2e:admin -- community-insights.spec.ts` 종료 **1**. mock 서버 listen EPERM 127.0.0.1:3303. 테스트 본문 미실행. 로그 `/private/tmp/community-phase4-e2e.log` |
| 샌드박스 밖 재시도 | 자동 승인 시스템이 `Rejected("approval request failed")`로 거절. 브라우저 검증·모바일 실화면·스크린샷 미완료 |

다음 할 일: 로컬 서버·Chromium 실행이 허용된 환경에서 신규 E2E를 실행하고 모바일 화면을 확인합니다. 운영 SQL 적용과 실제 글 게시·배포는 별도 운영 작업입니다.

Obsidian: 홈·작업 분류 기준·기존 logiloop 수동 노트를 읽고 추가 기록을 준비했으나, 작업 폴더 밖 저장 요청을 자동 승인 시스템이 `Rejected("approval request failed")`로 거절했습니다. 볼트에 저장하지 못했으며 이 문서에 작업 결과를 보존했습니다.

RESULT: 부분성공 — 4차 구현 및 npm run check(41파일·281개 테스트)는 통과했습니다. 샌드박스 포트 차단과 승인 요청 실패로 브라우저 E2E·모바일 화면 검수·Obsidian 저장은 미완료입니다.
