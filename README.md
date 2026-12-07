# PROBA 관리자 콘솔 – AI 모델 목업

TypeScript + React 19 + Tailwind CSS 4(Vite)로 만들었고, 실제 서비스의 디자인 토큰과 컴포넌트 스타일을 그대로 옮겼습니다.

**배포 사이트:** https://comes-shlee94.github.io/proba-admin-aimodel-mockup/ (설치 없이 브라우저에서 바로 볼 수 있습니다)

## 실행

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # 타입 체크(tsc -b) + 프로덕션 빌드
```

## 배포

`main`에 push하면 GitHub Actions(`.github/workflows/deploy.yml`)가 빌드해 GitHub Pages에 올립니다. 진행 상황은 저장소의 **Actions** 탭에서 볼 수 있습니다.

- **`public/` 파일 경로**: 사이트가 `/proba-admin-aimodel-mockup/` 아래에서 열리므로, 코드에서 `public/`의 파일을 쓸 때는 앞에 `import.meta.env.BASE_URL`을 붙입니다.
  `/images/...`로만 적으면 개발 서버에서는 보여도 배포 사이트에서는 깨집니다. 실제 서비스로 옮길 때는 `/images/...` 그대로 씁니다.

  ```tsx
  <img alt="PROBA" src={`${import.meta.env.BASE_URL}images/logo/proba-logo.png`} />
  ```

- **push 전 빌드 확인**: 배포 빌드는 타입 검사(`tsc -b`)를 하므로, `npm run dev`에서 잘 되더라도 `npm run build`가 통과하는지 확인합니다.
  빌드가 실패하면 배포되지 않고 사이트는 이전 상태로 남습니다.
- **배포와 같은 경로로 미리 보기**: 아래 두 명령을 실행하고 http://localhost:4173/proba-admin-aimodel-mockup/ 을 엽니다.
  Git Bash에서는 두 명령 앞에 각각 `MSYS_NO_PATHCONV=1`을 붙입니다.

  ```bash
  npm run build -- --base=/proba-admin-aimodel-mockup/
  npm run preview -- --base=/proba-admin-aimodel-mockup/
  ```

## 화면 구성과 기능

| 기능 | 내용 |
| --- | --- |
| AI 모델 목록 | 컬럼: 모델명 · 모델 공급자 · 활성화 · 모델 타입 · 추론 설정값 · 등록일 · 관리 |
| AI 모델 상세 조회 | 행(또는 모델명)을 누르면 오른쪽 드로어를 엶 |
| 추론 설정값 수정 | 드로어의 `수정` → 모델이 허용하는 값 중 선택 → `저장` |
| 활성화 / 비활성화 | `관리` 메뉴에서 변경 |

### 목록

- **모델 공급자**: 공급자 이름 텍스트 (OpenAI, Anthropic, Google, Upstage, NAVER Cloud)
- **활성화**: 조직 관리·사용자 관리의 상태 컬럼과 같은 배지 (`활성` 파랑 / `비활성` 빨강)
- **모델 타입**: `일반 모델` / `임베딩 모델`
- **추론 설정값**: 추론 강도 값만 텍스트로 표시 (`low`, `medium`, `high` …).
  임베딩 모델과 추론 기능이 없는 일반 모델은 `-`
- **관리**: 조직 관리·사용자 관리와 같은 톱니바퀴 버튼과 메뉴(아래쪽 공간이 부족하면 위로 열림)
  - `활성화`: 바로 적용 + 성공 토스트
  - `비활성화`: 확인 모달(“해당 모델을 사용하는 모든 스케줄이 정지됩니다.”) 후 적용 + 경고 토스트
  - 비활성화 제한(예: 최소 1개 활성 유지)은 아직 정해지지 않아 두지 않았습니다.

### 상세 드로어

- 테스트케이스 상세 드로어와 같은 형태: 화면 맨 위부터 아래까지, 폭 600px, 어두운 배경, 왼쪽 가장자리의 둥근 닫기(›) 버튼,
  오른쪽에서 밀려 들어오고 닫을 때 밀려 나감
- **기본 정보**: 모델명, 모델 공급자, 모델 타입, 활성화, Context 길이, 최대 출력 토큰, 단가, 등록일
  - 임베딩 모델의 Context 길이는 최대 입력 토큰, 최대 출력 토큰은 `-`
- **추론 설정값**: 현재 값, 설명, 선택 가능 값, 공급자 기본값. 공급자마다 이름이 다름:
  OpenAI `Reasoning Effort`, Anthropic `Effort`, Google `Thinking Level`, Upstage `Reasoning Effort`, NAVER Cloud `Thinking Effort`
- **닫기**: 드로어 바깥 클릭, 닫기 버튼, Esc. 어느 쪽이든 수정한 내용이 있으면 “변경사항을 저장할까요?”로 확인
  - `저장`: 저장 후 닫기 · `저장 안 함`: 저장하지 않고 닫기 · `취소`: 계속 수정
  - 저장이 진행되는 동안에는 닫히지 않음

### 현재 서비스에서 가져온 동작

- 관리 메뉴(톱니바퀴 이미지, 메뉴 모양과 위치), 비활성화 확인 모달 문구, 상태 배지
- 테스트케이스 상세 드로어의 레이아웃
- **토스트**: 오른쪽 아래 고정, 3초, 같은 메시지는 타이머만 갱신, 최대 3개

### 목업에서 정한 것 (확인 필요)

- 수정 화면 안내 문구 “변경한 추론 설정값은 저장 이후 시작되는 평가 실행부터 적용됩니다.”는 가정입니다.
- 목록에서 빠진 기존 컬럼 중 `단가`는 상세 드로어에 표시합니다. (`모델 ID`는 표시하지 않음)
- 부제목을 “평가에 사용할 AI 모델 조회 및 모델별 추론 설정값 관리”로 바꿨습니다.
- 다른 관리자 메뉴와 “워크스페이스로 돌아가기”는 이동하지 않고 안내 토스트만 띄웁니다.

### 목업 데이터

모델 ID, 추론 강도의 허용 값과 기본값, Context 길이, 최대 출력 토큰, 단가는 **2026-12-04 기준 공급자 공식 문서**를 따랐습니다
(OpenAI·Google·Upstage·NAVER Cloud는 문서 조사 후 교차 검증, Anthropic은 공식 API 레퍼런스).
Upstage Solar Pro 4는 문서의 `512K` / `128K`를 512,000 / 128,000으로 표시합니다.
등록일, 활성 여부, 현재 설정값은 가상 값입니다.

## 폴더 구조

```
src/
  index.css                      실제 서비스의 Tailwind 테마 토큰(ink, edge, admin …)과 전역 규칙
  components/
    layout/admin-layout.tsx      관리자 콘솔 레이아웃(그라데이션 배경, 사이드바, 헤더, 페이지 제목)
    ui/                          Badge, Button, Table, ConfirmDialog, Toaster, NoticeBox
  features/ai-models/
    ai-models-page.tsx           화면 상태: 상세 드로어, 수정, 저장 확인, 활성화/비활성화
    ai-model-table.tsx           목록 테이블
    manage-menu.tsx              관리(톱니바퀴) 메뉴
    ai-model-drawer.tsx          상세 드로어(기본 정보 + 추론 설정값 보기/수정)
    reasoning-editor.tsx         추론 강도 선택(라디오)
    model-badges.tsx             활성 상태 배지, 모델 타입 배지
    providers.ts                 공급자별 추론 강도 이름과 단계 설명
    mock-models.ts               목업 데이터
    use-ai-models.ts             목업 데이터 계층(저장 지연 600ms 흉내)
  stores/toast-store.ts          서비스의 useToastStore와 같은 동작
  lib/                           cn, 금액·토큰 형식, 한국어 조사(을/를), 모달 레이어(inert·포커스 가두기),
                                 입력 방식 기억(마우스로 닫으면 포커스 테두리 없이 복귀)
```

## 실제 코드베이스로 옮길 때

| 목업 | 실제 서비스(Next.js) |
| --- | --- |
| `components/ui/badge.tsx` | 기존 `Badge` (`variant="blue"/"red"`, `size="cs"` — 사용자 관리 상태 컬럼과 동일) |
| `manage-menu.tsx` | 기존 `DropdownMenu` + `/images/icon/admin/setting.png` (조직·사용자 관리의 관리 컬럼과 동일) |
| `ai-model-drawer.tsx` | 테스트케이스 상세와 같은 `Dialog`(`DialogContent` 오른쪽 600px 시트). 포커스 가두기와 inert는 Base UI가 처리 |
| `ConfirmDialog` | 기존 `DeleteDialog`/`AdminConfirmModal` (저장 확인은 버튼 3개로 확장 필요) |
| `stores/toast-store.ts` | 기존 `useToastStore` |
| `use-ai-models.ts` | React Query 조회/수정 훅으로 교체 (예: `PATCH /api/admin/models/:id`) |
| 클래스 이름 | 토큰 이름이 같아 그대로 사용 가능 (`text-ink`, `border-edge`, `bg-admin` …) |

> 로고(`public/images/logo`), 경고 아이콘(`public/images/icon/common/warn.png`), 톱니바퀴(`public/images/icon/admin/setting.png`)는 개발 서버에서 가져온 서비스 자산입니다.
