# 🎨 시각화 규칙 (skills_visualization)

> 이 문서는 InvestLens 대시보드의 **차트 자동 선택, 디자인 시스템(색상/테마/타이포그래피), 반응형 레이아웃, 인터랙션 규칙**을 정의합니다.
> 코드 생성 시 이 문서의 규칙을 준수하여 `chart-engine.js` 및 `index.css`를 구현합니다.

---

## 1. 차트 자동 선택 엔진 (Chart Mapping)

`skills_data_analysis.md`에서 분류된 데이터 유형과 존재하는 지표를 기반으로, 렌더링할 차트 목록을 자동으로 결정합니다.

### 1.1 데이터 유형 → 차트 매핑 테이블

#### 주식(Stock) 모드
| 차트 ID | 차트 유형 | 표시 데이터 | Plotly 차트 타입 | 우선순위 |
|---|---|---|---|---|
| `chart-financials-bar` | Horizontal Bar | PER, PBR, ROE, 부채비율을 종목별 비교 | `bar` (orientation: 'h') | 필수 |
| `chart-per-gauge` | Gauge | 선택된 종목(또는 평균)의 PER 수준 | `indicator` (mode: 'gauge+number') | 필수 |
| `chart-valuation-scatter` | Scatter | PER(X축) vs ROE(Y축) 매핑, 버블 크기 = 시가총액 | `scatter` (mode: 'markers') | 권장 |
| `chart-price-position` | Bullet/Bar | 52주 최저~최고 범위 내 현재가 위치 | `bar` (range bar 형태) | 권장 |
| `chart-sector-pie` | Doughnut | 섹터별 종목 수 또는 시가총액 비율 | `pie` (hole: 0.4) | 선택 |

#### ETF 모드
| 차트 ID | 차트 유형 | 표시 데이터 | Plotly 차트 타입 | 우선순위 |
|---|---|---|---|---|
| `chart-return-compare` | Grouped Bar | ETF별 1M/3M/1Y 수익률 비교 | `bar` | 필수 |
| `chart-expense-bar` | Bar | ETF별 총보수 비교 | `bar` | 필수 |
| `chart-tracking-scatter` | Scatter | 추적오차 vs 수익률 | `scatter` | 선택 |

#### 포트폴리오 모드
| 차트 ID | 차트 유형 | 표시 데이터 | Plotly 차트 타입 | 우선순위 |
|---|---|---|---|---|
| `chart-weight-donut` | Doughnut | 종목별 비중 분포 | `pie` (hole: 0.4) | 필수 |
| `chart-return-bar` | Bar | 종목별 수익률(%) | `bar` | 필수 |
| `chart-sector-weight` | Pie | 섹터별 합산 비중 | `pie` | 권장 |

### 1.2 차트 선택 알고리즘
```
1. 데이터 유형(주식/ETF/포트폴리오/범용)을 확인한다.
2. 위 매핑 테이블에서 해당 유형의 "필수" 차트를 모두 렌더링 대상으로 선택한다.
3. "권장" 차트는 해당 데이터 컬럼이 실제로 존재할 때만 추가한다.
4. "선택" 차트는 데이터 포인트가 3개 이상일 때만 추가한다.
5. 최종적으로 렌더링할 차트 배열을 반환한다.
```

---

## 2. 디자인 시스템 (Design System)

### 2.1 컬러 팔레트 (Color Palette)

#### 배경 및 표면 색상 (다크 테마)
| 용도 | 색상 코드 | CSS 변수명 | 설명 |
|---|---|---|---|
| 메인 배경 | `#0a0a1a` | `--color-bg-main` | 최상위 배경, 깊은 남색 계열 |
| 카드/패널 배경 | `#16213e` | `--color-bg-card` | 글래스모피즘 효과 적용 대상 |
| 카드 호버 배경 | `#1a2744` | `--color-bg-card-hover` | 카드 Hover 시 약간 밝아짐 |
| 보더 | `rgba(255, 255, 255, 0.08)` | `--color-border` | 카드/패널 테두리 (미세한 구분선) |
| 헤더 배경 | `rgba(22, 33, 62, 0.85)` | `--color-bg-header` | 글래스모피즘 + backdrop-filter |

#### 시맨틱 색상 (Semantic Colors)
| 상태 | 색상 코드 | CSS 변수명 | 사용 예시 |
|---|---|---|---|
| 상승/긍정 (Bullish) | `#00d4aa` | `--color-positive` | ROE 우수, PER 저평가, 수익률 양수 |
| 하락/부정 (Bearish) | `#ff4757` | `--color-negative` | 적자, 고평가, 수익률 음수 |
| 중립/정보 (Neutral) | `#3742fa` | `--color-neutral` | 적정 판정, 일반 정보 |
| 경고/주의 (Warning) | `#ffa502` | `--color-warning` | 부채비율 주의, 고평가 경고 |
| 강조 (Accent) | `#7c5cfc` | `--color-accent` | 브랜드 액센트, 활성 탭 |

#### 차트 데이터 색상 배열
멀티 데이터 시리즈 렌더링 시 순차 적용:
```javascript
const CHART_COLORS = [
  '#3742fa', // Indigo Blue
  '#7c5cfc', // Purple
  '#00d4aa', // Teal Green
  '#ffa502', // Amber
  '#ff6348', // Coral
  '#2ed573', // Light Green
  '#1e90ff', // Dodger Blue
  '#ff4757', // Red Pink
];
```

### 2.2 글래스모피즘 (Glassmorphism) 스타일
모든 카드와 패널에 적용할 글래스모피즘 CSS:
```css
.glass-card {
  background: rgba(22, 33, 62, 0.6);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
}
```

### 2.3 타이포그래피 (Typography)
| 용도 | 폰트 | 사이즈 | 굵기 | 색상 |
|---|---|---|---|---|
| 서비스 로고 | `'Inter', sans-serif` | 24px | 800 | `#ffffff` |
| 카드 수치 (큰 숫자) | `'Inter', sans-serif` | 28px | 700 | `#ffffff` |
| 카드 라벨 | `'Noto Sans KR', sans-serif` | 12px | 400 | `#8395a7` |
| 본문 텍스트 | `'Noto Sans KR', sans-serif` | 14px | 400 | `#dfe6e9` |
| 인사이트 본문 | `'Noto Sans KR', sans-serif` | 14px | 400 | `#dfe6e9` |
| 투자 등급 뱃지 | `'Inter', sans-serif` | 36px | 800 | 시맨틱 색상 |
| 차트 제목 | `'Noto Sans KR', sans-serif` | 16px | 600 | `#ffffff` |

- Google Fonts CDN으로 로드: `Inter` (영문/숫자), `Noto Sans KR` (한국어)

---

## 3. Plotly.js 글로벌 차트 설정

모든 Plotly 차트에 공통 적용할 `layout` 설정입니다. 다크 테마 대시보드와 시각적으로 일관성을 유지합니다.

```javascript
const PLOTLY_LAYOUT_DEFAULTS = {
  paper_bgcolor: 'rgba(0,0,0,0)',     // 투명 (카드 배경 사용)
  plot_bgcolor: 'rgba(0,0,0,0)',      // 투명
  font: {
    family: 'Inter, Noto Sans KR, sans-serif',
    color: '#dfe6e9',
    size: 12
  },
  margin: { t: 40, r: 20, b: 40, l: 50 },
  showlegend: true,
  legend: {
    bgcolor: 'rgba(0,0,0,0)',
    font: { color: '#8395a7', size: 11 }
  },
  xaxis: {
    gridcolor: 'rgba(255,255,255,0.05)',
    zerolinecolor: 'rgba(255,255,255,0.1)',
    tickfont: { color: '#8395a7' }
  },
  yaxis: {
    gridcolor: 'rgba(255,255,255,0.05)',
    zerolinecolor: 'rgba(255,255,255,0.1)',
    tickfont: { color: '#8395a7' }
  }
};

const PLOTLY_CONFIG = {
  responsive: true,          // 화면 크기 변화에 반응
  displayModeBar: false,     // 기본 모드바 숨김 (심사자 혼란 방지)
  staticPlot: false           // 인터랙션 유지
};
```

---

## 4. 반응형 레이아웃 규칙

### 4.1 브레이크포인트 (Breakpoints)
| 구간 | 너비 | 차트 그리드 | Summary Card 배치 |
|---|---|---|---|
| Desktop (Large) | `≥ 1200px` | 2열 그리드 (2 x N) | 가로 6개 나열 |
| Desktop (Medium) | `992px ~ 1199px` | 2열 그리드 | 가로 3개 × 2줄 |
| Tablet | `768px ~ 991px` | 1열 (차트 풀폭) | 가로 3개 × 2줄 |
| Mobile | `< 768px` | 1열 (차트 풀폭) | 가로 2개 × 3줄 |

### 4.2 CSS Grid 설정
```css
.chart-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 24px;
}

@media (max-width: 991px) {
  .chart-grid {
    grid-template-columns: 1fr;
  }
}
```

---

## 5. 인터랙션 및 애니메이션 규칙

### 5.1 차트 인터랙션
- **Hover 툴팁**: 모든 차트의 데이터 포인트에 마우스를 올리면 해당 수치와 종목명이 표시되는 Plotly 기본 hoverinfo 활성화
- **Legend 토글**: 범례(Legend)를 클릭하면 해당 데이터 시리즈가 차트에서 On/Off 토글
- **확대/축소**: 스크롤 줌은 비활성화 (의도치 않은 조작 방지), 필요시 Plotly의 드래그 줌만 허용

### 5.2 Summary Card 인터랙션
- **Hover 효과**: 카드에 마우스를 올리면 `translateY(-4px)` + `box-shadow` 강화
- **Explainability 툴팁**: 카드 내 수치 옆에 `ℹ️` 아이콘 배치, 마우스 오버 시 `"PER 8.5 < 10 → 저평가 (기준: PER<10)"` 형태의 판단 근거 텍스트 표시
- **색상 피드백**: 판단 결과(저평가/적정/고평가)에 따라 수치의 색상이 시맨틱 색상으로 동적 변경

### 5.3 애니메이션 (Micro-interactions)
| 요소 | 애니메이션 | CSS 설정 |
|---|---|---|
| 차트 렌더링 | Fade-in (투명 → 불투명) | `opacity: 0 → 1`, `transition: opacity 0.6s ease` |
| 카드 등장 | Slide-up + Fade-in | `transform: translateY(20px) → translateY(0)` + `opacity` |
| 카드 Hover | Float-up + Shadow | `transform: translateY(-4px)`, `box-shadow: 0 12px 40px rgba(0,0,0,0.4)` |
| 탭 전환 | Fade transition | 현재 탭 `opacity: 0 → 새 탭 opacity: 1`, 300ms |
| 알림 뱃지 등장 | Pulse + Fade-in | `@keyframes pulse` (1.5s infinite) |

### 5.4 애니메이션 CSS 상세
```css
/* 카드 등장 애니메이션 */
@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.summary-card {
  animation: slideUp 0.5s ease forwards;
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.summary-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.4);
}

/* 알림 뱃지 펄스 */
@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.6; }
}

.alert-badge {
  animation: pulse 1.5s ease-in-out infinite;
}
```
