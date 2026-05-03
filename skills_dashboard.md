# 🖥️ 대시보드 구성 규칙 (skills_dashboard)

> 이 문서는 InvestLens 대시보드의 **전체 화면 레이아웃, 컴포넌트 구성, 사용자 흐름(UX Flow), 인터랙션 행동 지침**을 정의합니다.
> 코드 생성 시 이 문서의 규칙을 준수하여 `index.html`, `index.css`, `app.js`를 구현합니다.

---

## 1. 전체 페이지 구조 (Page Layout)

### 1.1 섹션 순서 (위에서 아래로)
```
┌──────────────────────────────────────────────────────────┐
│ ① HEADER (헤더바)                                         │
├──────────────────────────────────────────────────────────┤
│ ② ALERT BANNER (경고 배너) — 조건부 표시                    │
├──────────────────────────────────────────────────────────┤
│ ③ DEMO NOTICE (데모 안내 배너) — 데모 모드 시에만             │
├──────────────────────────────────────────────────────────┤
│ ④ UPLOAD AREA (데이터 업로드 영역) — 드래그앤드롭             │
├──────────────────────────────────────────────────────────┤
│ ⑤ SUMMARY CARDS (요약 지표 카드 6개)                        │
├──────────────────────────────────────────────────────────┤
│ ⑥ INVESTMENT OPINION (투자 의견 패널)                       │
├──────────────────────────────────────────────────────────┤
│ ⑦ TABS (탭 네비게이션)                                      │
│   ┌─────────────┬─────────────┬─────────────┐            │
│   │ 📊 요약 차트  │ 🔍 종목 상세  │ 📋 데이터 테이블│            │
│   └─────────────┴─────────────┴─────────────┘            │
├──────────────────────────────────────────────────────────┤
│ ⑧ TAB CONTENT AREA (탭별 컨텐츠)                           │
│   - 탭 1: 차트 그리드 (2×N 레이아웃)                         │
│   - 탭 2: 종목 선택 드롭다운 + Bull/Bear + 등급              │
│   - 탭 3: 원본 데이터 테이블 (정렬/검색)                      │
├──────────────────────────────────────────────────────────┤
│ ⑨ FOOTER (면책 고지 + 크레딧)                               │
└──────────────────────────────────────────────────────────┘
```

### 1.2 섹션별 HTML ID 매핑
| 섹션 | HTML ID | 설명 |
|---|---|---|
| 헤더 | `#header` | 로고, 업로드/데모/템플릿 버튼 |
| 경고 배너 | `#alert-banner` | 경고 뱃지 컨테이너 (초기 숨김) |
| 데모 안내 | `#demo-notice` | 데모 모드 안내 텍스트 (초기 표시) |
| 업로드 영역 | `#upload-area` | 드래그앤드롭 + 파일 선택 |
| 요약 카드 | `#summary-cards` | 6개 KPI 카드 컨테이너 |
| 투자 의견 | `#investment-opinion` | 등급 뱃지 + 요약 문장 |
| 탭 바 | `#tab-bar` | 탭 버튼 3개 |
| 탭 컨텐츠 | `#tab-content` | 탭별 내용 영역 |
| 차트 그리드 | `#chart-grid` | 차트 컨테이너 (탭 1) |
| 종목 상세 | `#stock-detail` | 개별 종목 분석 (탭 2) |
| 데이터 테이블 | `#data-table-section` | 테이블 + 검색바 (탭 3) |
| 푸터 | `#footer` | 면책 + 기준일 |

---

## 2. 컴포넌트별 상세 구성

### 2.1 ① Header (헤더)
```html
<header id="header" class="glass-card">
  <div class="header-left">
    <span class="logo">🔷 InvestLens</span>
  </div>
  <div class="header-right">
    <button id="btn-upload">📂 데이터 업로드</button>
    <button id="btn-demo">▶ 데모 데이터</button>
    <button id="btn-template">⬇ 표준 템플릿</button>
  </div>
</header>
```
- `btn-upload`: 클릭 시 숨겨진 `<input type="file">` 트리거. `.csv`, `.json` 만 허용.
- `btn-demo`: 클릭 시 `skills_data_analysis.md` 6.1절의 내장 데모 데이터를 분석 엔진에 주입.
- `btn-template`: 클릭 시 표준 CSV 템플릿 파일을 자동 다운로드 (Blob → download).

### 2.2 ② Alert Banner (경고 배너)
- 초기 상태: `display: none`
- `skills_insight.md` 4절의 경고 규칙에 해당하는 종목이 감지되면 → `display: flex`로 전환
- 각 경고는 뱃지(Badge) 카드 형태로 가로 나열 (스크롤 가능)
- Critical 경고는 `pulse` 애니메이션 적용

### 2.3 ③ Demo Notice (데모 안내 배너)
```html
<div id="demo-notice" class="info-banner">
  💡 현재 데모 데이터(삼성전자, SK하이닉스 등 8개 종목) 기반 대시보드입니다.
  나만의 데이터를 업로드하여 분석해보세요!
</div>
```
- 데모 모드일 때만 표시
- 사용자가 자신의 데이터를 업로드하면 → `display: none`으로 전환

### 2.4 ④ Upload Area (데이터 업로드 영역)
```html
<div id="upload-area" class="glass-card upload-zone">
  <div class="upload-icon">📁</div>
  <p>CSV 또는 JSON 파일을 여기에 드래그하세요</p>
  <p class="sub-text">또는 <a id="file-select-link">파일 선택</a></p>
  <input type="file" id="file-input" accept=".csv,.json" hidden>
</div>
```
- **드래그 앤 드롭**: `dragover`, `dragleave`, `drop` 이벤트 핸들링
- **드래그 오버 시**: 테두리 색상 변경 (`--color-accent`), 배경 약간 밝아짐
- **파일 업로드 후**: 업로드 영역이 접혀들고(collapse), 스피너와 함께 `"데이터 파싱 중..."` 표시
- **파싱 완료 후**: 업로드 영역은 작은 크기로 유지(재업로드 가능), 대시보드 컨텐츠 활성화

### 2.5 ⑤ Summary Cards (요약 지표 카드)
6개의 KPI 카드를 가로로 배치합니다. 각 카드의 구성:

```html
<div class="summary-card glass-card">
  <div class="card-label">PER <span class="info-icon" data-tooltip="...">ℹ️</span></div>
  <div class="card-value" style="color: var(--color-positive)">8.7배</div>
  <div class="card-status">저평가</div>
</div>
```

| 카드 순서 | 표시 지표 | 값 형식 | 상태 표시 |
|---|---|---|---|
| 1 | 시가총액 (평균 또는 선택 종목) | `₩{값}조` | — |
| 2 | PER | `{값}배` | 저평가/적정/고평가 |
| 3 | PBR | `{값}배` | 저평가/적정/고평가 |
| 4 | ROE | `{값}%` | 우수/양호/보통 |
| 5 | 52주 최고 | `₩{값}` | — |
| 6 | 52주 최저 | `₩{값}` | — |

- 멀티 종목 모드: 각 카드는 **평균값**을 표시하며, 카드 하단에 `"(8개 종목 평균)"` 서브 텍스트
- 종목 상세 탭에서 특정 종목 선택 시: 해당 종목의 개별 값으로 갱신
- **ℹ️ 아이콘**: 마우스 오버 시 Explainability 툴팁 표시 (산출 근거)
- **색상**: `skills_data_analysis.md` 4절의 판정 결과에 따라 `--color-positive/neutral/warning/negative` 동적 반영

### 2.6 ⑥ Investment Opinion (투자 의견 패널)
```html
<div id="investment-opinion" class="glass-card opinion-panel">
  <div class="grade-badge">B+</div>
  <div class="opinion-text">
    📊 밸류에이션 또는 수익성 면에서 매력적인 포인트가 존재합니다.
  </div>
</div>
```
- `grade-badge`: 큰 폰트(36px, Bold), 등급별 시맨틱 색상으로 표시
- `opinion-text`: `skills_insight.md` 3절의 요약 문장을 표시

### 2.7 ⑦ Tab Bar (탭 네비게이션)
3개 탭으로 구성:

| 탭 번호 | 라벨 | 아이콘 | 컨텐츠 |
|---|---|---|---|
| 탭 1 | 요약 차트 | 📊 | 차트 그리드 (2×N) |
| 탭 2 | 종목 상세 | 🔍 | 종목 드롭다운 + 개별 분석 + Bull/Bear |
| 탭 3 | 데이터 테이블 | 📋 | Raw 데이터 + 정렬 + 검색 |

- 활성 탭: `--color-accent` 하단 보더 + 텍스트 색상 강조
- 비활성 탭: `--color-sub-text` 색상
- 탭 전환 시: Fade 트랜지션 (300ms)

### 2.8 탭 1 컨텐츠: 차트 그리드
- `skills_visualization.md` 1절의 차트 매핑 결과에 따라 차트를 자동 배치
- 2열(Desktop) 또는 1열(Mobile) 그리드
- 각 차트 카드는 `glass-card` 스타일 적용
- 차트 카드 구성: `<div class="chart-title">{차트 제목}</div>` + `<div id="{차트 ID}"></div>`

### 2.9 탭 2 컨텐츠: 종목 상세 분석
```html
<div id="stock-detail">
  <select id="stock-selector">
    <option>삼성전자</option>
    <option>SK하이닉스</option>
    ...
  </select>
  
  <div class="detail-grid">
    <div class="detail-grade glass-card">
      <!-- 등급 뱃지 + 점수 산출 근거 -->
    </div>
    <div class="detail-bull glass-card">
      <!-- Bull Points 리스트 -->
    </div>
    <div class="detail-bear glass-card">
      <!-- Bear Points 리스트 -->
    </div>
    <div class="detail-radar glass-card">
      <!-- 레이더 차트 (성장성/수익성/안정성/밸류에이션/배당) -->
    </div>
  </div>
</div>
```
- 드롭다운(select)에서 종목 변경 시 → 해당 종목의 등급, Bull/Bear, 레이더 차트를 동적으로 갱신
- Bull/Bear 포인트는 아이콘 + 텍스트 리스트로 렌더링
- 레이더 차트는 5개 축: 성장성(ROE 기반), 수익성(PER 역수 기반), 안정성(부채비율 역수 기반), 밸류에이션(PBR 역수 기반), 배당(배당수익률 기반)

#### 레이더 차트 축 정규화 규칙 (0~100 스케일)
| 축 | 원본 지표 | 정규화 공식 | 설명 |
|---|---|---|---|
| 성장성 | ROE | `min(ROE / 20 * 100, 100)` | ROE 20%를 100으로 |
| 수익성 | PER | `max(0, (1 - PER/50) * 100)` | PER 낮을수록 좋음 |
| 안정성 | 부채비율 | `max(0, (1 - 부채비율/300) * 100)` | 부채 낮을수록 좋음 |
| 밸류에이션 | PBR | `max(0, (1 - PBR/5) * 100)` | PBR 낮을수록 좋음 |
| 배당 | 배당수익률 | `min(배당수익률 / 6 * 100, 100)` | 배당 6%를 100으로 |

### 2.10 탭 3 컨텐츠: 데이터 테이블
```html
<div id="data-table-section">
  <div class="table-controls">
    <input type="text" id="table-search" placeholder="🔍 종목명 검색...">
  </div>
  <table id="data-table">
    <thead>
      <tr>
        <th data-sort="name">종목명 ▼</th>
        <th data-sort="price">현재가 ▼</th>
        <th data-sort="per">PER ▼</th>
        ...
      </tr>
    </thead>
    <tbody>
      <!-- 동적 렌더링 -->
    </tbody>
  </table>
</div>
```
- **정렬**: `<th>` 클릭 시 해당 컬럼 기준 오름차순/내림차순 토글 정렬
- **검색**: `#table-search` 입력 시 종목명 기준 실시간 필터링 (debounce 200ms)
- **셀 색상**: 수치 셀에 판정 상태별 시맨틱 색상 적용 (PER 저평가 → 녹색 텍스트 등)
- **결측값**: `null` 값은 `"—"` 으로 표시, 회색 텍스트

---

## 3. 사용자 플로우 (UX Flow) 상세

### 3.1 초기 접속 (데모-퍼스트 전략)
```
1. 페이지 로드 완료
2. 내장 데모 데이터(8개 종목)를 분석 엔진에 자동 주입
3. 데모 안내 배너 표시: "💡 현재 데모 데이터 기반 대시보드입니다."
4. Summary Cards → 8개 종목 평균값으로 렌더링
5. 투자 의견 패널 → 전체 데이터 통합 요약 표시
6. 탭 1 (요약 차트) → 자동 활성화, 차트 Fade-in
7. 경고 배너 → 해당 조건 종목 있으면 표시
```

### 3.2 사용자 데이터 업로드 플로우
```
1. 사용자가 CSV/JSON 파일을 드래그 또는 버튼 클릭으로 업로드
2. 업로드 영역에 스피너 표시: "데이터 파싱 중..."
3. data-parser.js: Papa Parse로 파싱 → 스키마 매핑 시도
4. 매핑 성공 (표준 지표 2개 이상):
   a. 데모 데이터를 사용자 데이터로 교체
   b. 데모 안내 배너 숨김
   c. 분석 엔진 실행 → 대시보드 전체 갱신
   d. 업로드 영역 축소 (재업로드 가능)
5. 매핑 실패 (표준 지표 2개 미만):
   a. 에러 메시지: "데이터 형식을 인식할 수 없습니다."
   b. "표준 템플릿 다운로드" 버튼 강조 표시 (pulse 애니메이션)
   c. 기존 대시보드(데모 데이터) 유지
```

### 3.3 탭 전환 플로우
```
1. 사용자가 탭 버튼 클릭
2. 현재 탭 컨텐츠 Fade-out (opacity 1 → 0, 150ms)
3. 새 탭 컨텐츠 Fade-in (opacity 0 → 1, 150ms)
4. 탭 바에서 활성 탭 스타일 업데이트
5. (탭 2 진입 시) 첫 번째 종목을 기본 선택하여 상세 분석 표시
```

---

## 4. 에러 상태 UI

### 4.1 파싱 실패 에러 화면
```html
<div class="error-panel glass-card">
  <div class="error-icon">📛</div>
  <h3>데이터 형식을 인식할 수 없습니다</h3>
  <p>업로드된 파일의 컬럼명이 투자 지표와 매칭되지 않았습니다.</p>
  <p>아래 표준 템플릿을 다운로드하여 데이터를 맞춰주세요.</p>
  <button id="btn-template-error" class="btn-accent pulse">
    ⬇ 표준 데이터 템플릿 다운로드
  </button>
</div>
```

### 4.2 빈 데이터 안내
- 파싱은 성공했으나 유효한 row가 0개인 경우:
  - `"업로드된 데이터에 유효한 항목이 없습니다. 데이터를 확인해주세요."` 표시

---

## 5. 접근성 및 성능 고려

### 5.1 접근성 (Accessibility)
- 모든 버튼에 `aria-label` 속성 부여
- 차트 이미지에 대체 텍스트(alt text 또는 aria-label)로 주요 수치 요약 제공
- 색상만으로 정보를 전달하지 않도록, 텍스트 라벨("저평가", "위험" 등)을 반드시 병기

### 5.2 성능 최적화
- Plotly.js는 CDN으로 로드 (`plotly-2.x.x.min.js`)
- Papa Parse는 CDN으로 로드
- Google Fonts는 `display=swap` 옵션으로 비동기 로드
- 차트 렌더링은 `requestAnimationFrame` 또는 `setTimeout(0)` 으로 메인 스레드 블로킹 방지
- 대규모 데이터(100행 이상) 테이블은 가상 스크롤(Virtual Scroll) 대신 페이지네이션(20행 단위) 적용

### 5.3 SEO 메타 태그
```html
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="description" content="InvestLens - 투자 데이터를 업로드하면 자동으로 분석·시각화·인사이트를 생성하는 지능형 대시보드">
  <meta name="keywords" content="투자, 대시보드, 주식 분석, PER, ROE, 밸류에이션, InvestLens">
  <title>InvestLens | 투자 데이터 인사이트 대시보드</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&family=Noto+Sans+KR:wght@400;500;600;700&display=swap" rel="stylesheet">
</head>
```
