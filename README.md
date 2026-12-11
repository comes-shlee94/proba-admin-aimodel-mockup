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
| AI 모델 목록 | 컬럼: 모델명 · 공급사 · 모델 타입 · 추론 강도값 · 활성화 · 등록일 · 관리 |
| 모델 추가 | 목록 오른쪽 위 `모델 추가` → 가운데 모달에서 입력 → `추가` |
| AI 모델 상세 조회 | 행(또는 모델명)을 누르면 오른쪽 드로어를 엶 |
| 상세 수정 | 드로어 아래쪽 `수정` → 기본 정보, 추론 강도값, API 요청 옵션 수정 → `저장` |
| 활성화 / 비활성화 | `관리` 메뉴에서 변경 |

### 목록

- **모델명**: API를 호출할 때 쓰는 모델 ID (예: `gpt-6.2-sol`)
- **공급사**: OpenAI, Anthropic, Google 중 하나
- **모델 타입**: `Chat` / `Embedding`
- **추론 강도값**: 추론 강도 값만 텍스트로 표시 (`low`, `medium`, `high` …).
  Embedding 모델과 추론 기능이 없는 Chat 모델은 `-`
- **활성화**: 조직 관리·사용자 관리의 상태 컬럼과 같은 배지 (`활성` 파랑 / `비활성` 빨강)
- **관리**: 조직 관리·사용자 관리와 같은 톱니바퀴 버튼과 메뉴(아래쪽 공간이 부족하면 위로 열림)
  - `활성화`: 바로 적용 + 성공 토스트
  - `비활성화`: 확인 모달(“해당 모델을 사용하는 모든 스케줄이 정지됩니다.”) 후 적용 + 경고 토스트
  - 비활성화 제한(예: 최소 1개 활성 유지)은 아직 정해지지 않아 두지 않았습니다.

### 모델 추가

- 조직 관리의 `조직 추가`와 같은 가운데 모달: 제목 없이 입력 항목부터 시작하고, 아래쪽에 `취소` · `추가`
- **입력 항목**: 모델명, 공급사, 모델 타입, Context 길이, 최대 출력 토큰, 이미지 입력, 임베딩 최대 차원(Embedding),
  단가(입력 · 출력, USD, 1M 토큰당), 추론 강도값(선택 가능 값, 공급사 기본값, 추론 강도값), API 요청 옵션(Chat)
  - `모델명`에는 모델 ID를 입력(예: `gpt-6.2-sol`). 따로 있던 `모델 ID` 항목은 없앰
  - `공급사`는 드롭다운에서 선택(OpenAI, Anthropic, Google)
  - `이미지 입력`(모델 타입과 상관없이 모든 모델): 입력 데이터에 이미지를 포함하는지 라디오 버튼으로 `포함` / `미포함` 중 선택.
    처음에는 아무것도 선택되어 있지 않아 꼭 골라야 함
  - `임베딩 최대 차원`(Embedding): 모델이 돌려주는 벡터의 최대 차원 수(1 이상). 이미지 입력 오른쪽 칸에 나옴
  - `단가`는 USD로만 입력. 통화 선택은 없음. 정수 6자리, 소수 4자리까지
  - `Embedding`을 고르면 최대 출력 토큰과 출력 단가는 입력할 수 없게(`-`) 바뀌어 저장되지 않고, 추론 강도값 항목이 빠지며,
    임베딩 최대 차원이 나옴(Chat으로 돌아가면 빠짐). 이미지 입력은 그대로 남음
  - `선택 가능 값`은 값을 직접 입력해 목록에 추가: Enter 또는 `값 추가`, 쉼표로 여러 개를 한 번에(`low, medium, high`).
    추가한 순서대로 쌓이고 각 값의 ×로 삭제. 공백이 든 값, 20자를 넘는 값, 이미 있는 값(대소문자 구분 없음)은 추가되지 않고,
    값을 모두 합친 길이가 쉼표를 포함해 100자를 넘어도 추가되지 않음.
    입력만 하고 추가하지 않은 값이 남아 있으면 안내가 뜨고 `추가`·`저장`이 꺼짐. 이 값도 입력한 내용으로 보므로 닫을 때 확인함
  - `공급사 기본값`과 `추론 강도값`은 추가한 값 중에서 선택. 선택한 값을 목록에서 지우면 다시 골라야 함
  - 선택 가능 값을 하나도 추가하지 않으면 추론 강도를 지원하지 않는 모델로 저장
  - 추론 강도값이 비어 있을 때 공급사 기본값을 고르면 추론 강도값도 같은 값으로 채워짐
  - `API 요청 옵션`(Chat): 고른 공급사에 해당하는 옵션만 나옴. 공급사를 고르기 전에는 안내 문구만 보임
    - Anthropic: `Thinking 방식`(드롭다운: 보내지 않음 / adaptive / disabled), `출력 토큰 배수`(0.01~99.99, 소수 둘째 자리까지, 기본 1.00)
    - OpenAI: `스키마 길이 제한 빼기`, `explicit 캐시 모드`, `prompt_cache_key 보내기`, `service_tier 보내기`(스위치, 기본 꺼짐)
    - Google: `service_tier 보내기`(스위치, 기본 꺼짐)
    - 다른 공급사의 옵션과 Embedding 모델의 옵션은 기본값으로 저장
- 필수 항목을 모두 채워야 `추가`가 켜짐. 모델명은 공백 없이 입력하고, 같은 공급사 안에서 중복 불가(대소문자 구분)
- 추가한 모델은 `활성` 상태로 목록 맨 위에 들어가고 성공 토스트가 뜸
- 바깥을 눌러도 닫히지 않음. 입력한 내용이 있을 때 `취소`나 Esc를 누르면 “모델 추가를 취소할까요?”로 확인

### 상세 드로어

- 테스트케이스 상세 드로어와 같은 형태: 화면 맨 위부터 아래까지, 폭 600px, 어두운 배경, 왼쪽 가장자리의 둥근 닫기(›) 버튼,
  오른쪽에서 밀려 들어오고 닫을 때 밀려 나감
- **기본 정보**: 모델명, 공급사, 모델 타입, 활성화, Context 길이, 최대 출력 토큰, 이미지 입력(`포함` / `미포함`),
  임베딩 최대 차원(Embedding만, 예 `3,072 차원`), 단가(USD), 등록일
  - Embedding 모델의 Context 길이는 최대 입력 토큰, 최대 출력 토큰은 `-`
- **추론 강도값**: 현재 값, 선택 가능 값, 공급사 기본값. 공급사와 상관없이 같은 이름 `추론 강도값`으로 표시
- **API 요청 옵션**(Chat): 공급사에 해당하는 옵션과 값(Thinking 방식, `1.20배`, 스위치는 `켜짐` / `꺼짐`)
- **수정**: 아래쪽 `수정` → 모델명부터 단가까지의 기본 정보(활성화 제외), 추론 강도값(선택 가능 값, 공급사 기본값, 값),
  API 요청 옵션을 모델 추가와 같은 규칙으로 수정. 바꾼 내용이 있고 입력값이 올바를 때만 `저장`이 켜짐
  - 활성화는 `관리` 메뉴에서만 바꿈. 등록일은 바꿀 수 없음
- **닫기**: 드로어 바깥 클릭, 닫기 버튼, Esc. 어느 쪽이든 수정한 내용이 있으면 “변경사항을 저장할까요?”로 확인
  - `저장`: 저장 후 닫기 · `저장 안 함`: 저장하지 않고 닫기 · `취소`: 계속 수정
  - 입력값에 오류가 있으면 저장할 수 없으므로 “저장하지 않고 닫을까요?”로 확인
  - 저장이 진행되는 동안에는 닫히지 않음

### 현재 서비스에서 가져온 동작

- 관리 메뉴(톱니바퀴 이미지, 메뉴 모양과 위치), 비활성화 확인 모달 문구, 상태 배지
- 테스트케이스 상세 드로어의 레이아웃
- **토스트**: 오른쪽 아래 고정, 3초, 같은 메시지는 타이머만 갱신, 최대 3개

### 목업에서 정한 것 (확인 필요)

- 수정 화면 안내 문구 “변경한 내용은 저장 이후 시작되는 평가 실행부터 적용됩니다.”는 가정입니다.
- 목록에서 빠진 기존 컬럼 중 `단가`는 상세 드로어에 표시합니다. 기존 `모델 ID` 컬럼은 모델명으로 합쳤습니다.
- 부제목을 “평가에 사용할 AI 모델 조회 및 모델별 추론 강도값 관리”로 바꿨습니다.
- 다른 관리자 메뉴와 “워크스페이스로 돌아가기”는 이동하지 않고 안내 토스트만 띄웁니다.
- 추가한 모델은 `활성`으로 시작합니다. 모델명(모델 ID)은 공백 없이 입력하도록 정했습니다(100자는 `model_name varchar(100)`).
- 공급사 목록은 목업 데이터에 있는 OpenAI, Anthropic, Google 세 곳입니다.
- 이미지 입력은 최대 출력 토큰 바로 다음에 두었고, 임베딩 최대 차원은 그 오른쪽 칸(상세 드로어에서는 바로 아래 행)에 둡니다.
  Chat 모델에서는 임베딩 최대 차원을 `-`로 남기지 않고 숨깁니다. 임베딩 최대 차원은 필수이며 1 이상, 단위는 `차원`으로 표시합니다.
- 모델 타입을 바꿔도 입력한 값은 남아 있습니다. 예를 들어 임베딩 최대 차원을 입력한 뒤 Chat으로 바꿨다가 다시 Embedding으로 돌아오면
  그 값이 그대로 보입니다. 저장할 때는 저장하는 모델 타입에 해당하는 값만 저장합니다.
- 선택 가능 값은 공백 없이, 중복 불가(대소문자 구분 없음)로 정했고, 쉼표로 여러 개를 한 번에 추가할 수 있습니다.
- API 요청 옵션은 추론 강도값 아래의 별도 섹션으로, Chat 모델에만 둡니다. Thinking 방식·출력 토큰 배수(Anthropic)와
  스키마 길이 제한 빼기·explicit 캐시 모드·prompt_cache_key 보내기(OpenAI)는 컬럼 설명을 따랐습니다.
  service_tier 보내기를 OpenAI·Google에만 둔 것은 목업에서 정했습니다(Anthropic의 service tier는 공식 문서에 legacy로 나오고, 등록된 Claude 5.5 모델은 지원하지 않음).
- 켜고 끄는 옵션은 실제 서비스의 ToggleRow처럼 왼쪽 이름, 오른쪽 스위치로 그렸습니다. 이름 아래 설명 한 줄은 목업에서 더한 것이고(실제 ToggleRow에는 없음),
  옵션 이름과 설명 문구도 목업에서 정했습니다.
- 출력 토큰 배수는 0.01 이상으로 정했습니다(필수와 최대 99.99는 `numeric(4,2) NOT NULL`에서 옴).
- 저장할 때 모델 타입·공급사에 해당하지 않는 요청 옵션은 기본값으로 저장합니다. 예를 들어 OpenAI 모델을 Google로 바꿔 저장하면
  OpenAI 전용 스위치는 꺼진 값으로 저장됩니다.

### 목업 데이터

모델명(모델 ID), 추론 강도의 선택 가능 값과 기본값, Context 길이, 최대 출력 토큰, 단가(USD)는 **2026-12-04 기준**,
이미지 입력과 임베딩 최대 차원은 **2026-12-10 기준 공급사 공식 문서**를 따랐습니다
(OpenAI·Google은 문서 조사 후 교차 검증, Anthropic은 공식 API 레퍼런스).
이미지 입력은 Chat 모델 8개와 gemini-embedding-2가 `포함`, text-embedding-3-large · text-embedding-3-small이 `미포함`(텍스트만)입니다.
임베딩 최대 차원은 text-embedding-3-large 3,072, text-embedding-3-small 1,536, gemini-embedding-2 3,072입니다.
한국 모델(NAVER Cloud, Upstage)은 목업 데이터와 공급사 목록에서 뺐습니다.
등록일, 활성 여부, 현재 추론 강도값, API 요청 옵션 값은 가상 값입니다.

## DB 컬럼과 화면 항목

`adm_ai_model` 테이블의 컬럼과 화면 항목의 대응입니다. 화면의 입력 제한은 컬럼 정의에 맞췄습니다.

| 컬럼 | 화면 항목 | 화면의 입력 제한 |
| --- | --- | --- |
| `model_name` | 모델명 | 100자, 공백 불가. `(provider, model_name)` 유니크 키에 맞춰 같은 공급사 안에서 중복 불가(대소문자 구분) |
| `provider` | 공급사 | 드롭다운 |
| `model_type` | 모델 타입 | `CHAT` / `EMBEDDING` |
| `context_window` · `max_output_tokens` | Context 길이 · 최대 출력 토큰 | 1 이상의 정수 |
| `accepts_images` | 이미지 입력 | 포함 = Y, 미포함 = N |
| `max_dimensions` | 임베딩 최대 차원 | Embedding만, Chat은 비움 |
| `price_in` · `price_out` | 단가(입력 · 출력) | `numeric(12,6)`: 정수 6자리까지(소수는 화면에서 4자리) |
| `efforts` | 선택 가능 값 | 쉼표로 이어 붙여 100자 이내 |
| `default_effort` | 공급사 기본값 | 값마다 20자 이내 |
| `use_effort` | 추론 강도값 | 선택 가능 값 중 하나 |
| `thinking` | Thinking 방식 | 비움(보내지 않음) / adaptive / disabled |
| `output_token_factor` | 출력 토큰 배수 | `numeric(4,2)`: 최대 99.99, 소수 둘째 자리까지 (0.01 이상은 목업에서 정함) |
| `strip_schema_lengths` · `explicit_cache_mode` · `send_prompt_cache_key` · `send_service_tier` | 스위치 4개 | Y/N |
| `active_yn` | 활성화 | `관리` 메뉴에서 변경 |
| `use_yn` | (화면 없음) | 소프트 삭제 여부. `N`은 삭제된 모델로, 목록에 나오지 않음 |
| `created_at` | 등록일 | 바꿀 수 없음 |

## 폴더 구조

```
src/
  index.css                      실제 서비스의 Tailwind 테마 토큰(ink, edge, admin …)과 전역 규칙
  components/
    layout/admin-layout.tsx      관리자 콘솔 레이아웃(그라데이션 배경, 사이드바, 헤더, 페이지 제목)
    ui/                          Badge, Button, Table, ConfirmDialog, Toaster, NoticeBox,
                                 form-controls(입력란 · 숫자 입력 · 선택 · 라디오 버튼 · 스위치 · 필드 라벨)
  features/ai-models/
    ai-models-page.tsx           화면 상태: 모델 추가, 상세 드로어, 수정, 저장 확인, 활성화/비활성화
    ai-model-table.tsx           목록 테이블
    manage-menu.tsx              관리(톱니바퀴) 메뉴
    add-model-dialog.tsx         모델 추가 모달
    ai-model-drawer.tsx          상세 드로어(기본 정보 + 추론 강도값 + API 요청 옵션 보기/수정)
    model-form.tsx               추가·수정 공용 입력 양식(기본 정보, 추론 강도값 · 선택 가능 값 직접 입력, API 요청 옵션)
    model-draft.ts               입력 중인 값, 입력값 검사(필수 · 중복 · 공백), 저장할 값으로 변환
    model-badges.tsx             활성 상태 배지, 모델 타입 배지
    model-types.ts               모델 타입 표기(Chat / Embedding)
    providers.ts                 공급사 목록(OpenAI, Anthropic, Google)
    request-options.ts           API 요청 옵션: 기본값, 공급사별로 보이는 옵션, 이름과 설명 문구
    mock-models.ts               목업 데이터
    use-ai-models.ts             목업 데이터 계층(저장·추가 지연 600ms 흉내)
  stores/toast-store.ts          서비스의 useToastStore와 같은 동작
  lib/                           cn, 금액(USD)·토큰·차원·날짜 형식, 숫자 입력 정리, 한국어 조사(을/를), 모달 레이어(inert·포커스 가두기),
                                 입력 방식 기억(마우스로 닫으면 포커스 테두리 없이 복귀)
```

## 실제 코드베이스로 옮길 때

| 목업 | 실제 서비스(Next.js) |
| --- | --- |
| `components/ui/badge.tsx` | 기존 `Badge` (`variant="blue"/"red"`, `size="cs"` — 사용자 관리 상태 컬럼과 동일) |
| `manage-menu.tsx` | 기존 `DropdownMenu` + `/images/icon/admin/setting.png` (조직·사용자 관리의 관리 컬럼과 동일) |
| `ai-model-drawer.tsx` | 테스트케이스 상세와 같은 `Dialog`(`DialogContent` 오른쪽 600px 시트). 포커스 가두기와 inert는 Base UI가 처리 |
| `add-model-dialog.tsx` | 조직 추가와 같은 기존 `Dialog` 모달 |
| `components/ui/form-controls.tsx` | 기존 `Input` · `Select` · `RadioGroup` · `Switch`와 필드 라벨(필수 별표 `field-required`). 옵션 행은 `ToggleRow`에 설명 한 줄을 더한 형태라 옮길 때 넓혀야 함. 목업의 선택란은 브라우저 기본 `<select>`, 라디오 버튼은 기본 `<input type="radio">`에 `RadioGroupItem` 모양을, 스위치는 `<button role="switch">`에 `Switch` 모양을 입힌 것 |
| `ConfirmDialog` | 기존 `DeleteDialog`/`AdminConfirmModal` (저장 확인은 버튼 3개로 확장 필요) |
| `stores/toast-store.ts` | 기존 `useToastStore` |
| `use-ai-models.ts` | React Query 조회·추가·수정 훅으로 교체 (예: `POST /api/admin/models`, `PATCH /api/admin/models/:id`) |
| 클래스 이름 | 토큰 이름이 같아 그대로 사용 가능 (`text-ink`, `border-edge`, `bg-admin` …) |

> 로고(`public/images/logo`), 경고 아이콘(`public/images/icon/common/warn.png`), 톱니바퀴(`public/images/icon/admin/setting.png`)는 개발 서버에서 가져온 서비스 자산입니다.
