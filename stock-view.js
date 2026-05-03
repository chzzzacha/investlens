// stock-view.js — 단일 종목 BNAI 스타일 인포그래픽 뷰

const StockView = {

  render(containerId, data) {
    const container = document.getElementById(containerId);
    if (!container || !data) return;
    const ev = InsightEngine.evaluateStock(data);
    container.innerHTML = this._buildHTML(data, ev);
  },

  // ── helpers ────────────────────────────────────────────────

  _v(val, suffix, fallback) {
    if (val === null || val === undefined) return fallback !== undefined ? fallback : 'N/A';
    return `${val}${suffix || ''}`;
  },

  _pc(pct) {
    if (pct === null || pct === undefined) return '#e0e0e0';
    return pct >= 0 ? '#2ecc71' : '#e74c3c';
  },

  _arrow(pct) {
    if (pct === null || pct === undefined) return '';
    return pct >= 0 ? '&#9650;' : '&#9660;';
  },

  _gradeColor(grade) {
    return { A: '#2ecc71', 'B+': '#27ae60', B: '#3498db', C: '#f39c12', D: '#e74c3c' }[grade] || '#888';
  },

  _recLabel(rec) {
    return { buy: '매수', strong_buy: '강력매수', hold: '보유', sell: '매도', underperform: '비중축소' }[(rec || '').toLowerCase()] || rec || '';
  },

  _fmtShares(n) {
    if (!n) return 'N/A';
    if (n >= 1e9) return (n / 1e9).toFixed(2) + 'B주';
    if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M주';
    return Number(n).toLocaleString() + '주';
  },

  _fmtPrice(val, curr) {
    if (!val) return 'N/A';
    const sym = curr === 'KRW' ? '₩' : '$';
    return sym + Number(val).toLocaleString(undefined, { maximumFractionDigits: curr === 'KRW' ? 0 : 2 });
  },

  _perColor(per) {
    if (per === null || per === undefined) return '#888';
    if (per < 0) return '#e74c3c';
    if (per < 10) return '#2ecc71';
    if (per > 25) return '#f39c12';
    return '#ecf0f1';
  },

  // ── opinion builder (rule-based) ──────────────────────────

  _opinion(d, ev) {
    const { grade, evals } = ev;
    const desc = { A: '우수한 투자 후보', 'B+': '긍정적 투자 후보', B: '적정 수준의 투자 대상', C: '주의가 필요한 종목', D: '고위험·투기적 종목' };
    const parts = [`종합 등급 <strong>${grade}</strong> — ${desc[grade] || ''}`];

    if (evals.per?.status === 'positive') parts.push(`PER ${d.per}배(저평가)`);
    else if (evals.per?.status === 'negative') parts.push('순이익 적자');
    else if (evals.per?.status === 'warning') parts.push(`PER ${d.per}배(고평가)`);

    if (evals.roe?.status === 'positive') parts.push(`ROE ${d.roe}%(우수)`);
    else if (evals.roe?.status === 'negative') parts.push('ROE 음수(자본 잠식)');

    if (evals.pbr?.status === 'positive') parts.push(`PBR ${d.pbr}배(순자산 저평가)`);
    if (evals.debt?.status === 'negative') parts.push(`부채비율 ${d.debtRatio}%(재무 위험)`);
    else if (evals.debt?.status === 'positive') parts.push(`부채비율 ${d.debtRatio}%(안정적 재무)`);

    if (d.analystTarget?.mean && d.price) {
      const up = ((d.analystTarget.mean - d.price) / d.price * 100).toFixed(1);
      parts.push(`애널리스트 목표가 대비 ${up >= 0 ? '+' : ''}${up}% (평균 목표 ${this._fmtPrice(d.analystTarget.mean, d.currency)})`);
    }

    return parts.join(' · ') + '. 투자 결정은 반드시 추가 실사 후 본인 판단으로 이루어져야 합니다.';
  },

  // ── main HTML builder ──────────────────────────────────────

  _buildHTML(d, ev) {
    const curr = d.currency;
    const priceStr = this._fmtPrice(d.price, curr);
    const pc = this._pc(d.changePct);
    const gradeColor = this._gradeColor(ev.grade);
    const opinion = this._opinion(d, ev);

    let pos52w = null;
    if (d.price && d.high52w && d.low52w && d.high52w !== d.low52w) {
      pos52w = Math.max(0, Math.min(100, Math.round((d.price - d.low52w) / (d.high52w - d.low52w) * 100)));
    }

    const analystStr = d.analystTarget?.mean
      ? `${this._fmtPrice(d.analystTarget.low, curr)} ~ ${this._fmtPrice(d.analystTarget.high, curr)}`
      : 'N/A';

    // ── metric cards ──
    const metrics = [
      { label: '시가총액',       value: d.marketCap || 'N/A',  sub: d.sector || '' },
      { label: 'PER',           value: this._v(d.per, '배'),   sub: ev.evals.per?.text || '',  color: this._perColor(d.per) },
      { label: 'PBR',           value: this._v(d.pbr, '배'),   sub: ev.evals.pbr?.text || '',  color: d.pbr < 1 ? '#2ecc71' : d.pbr > 3 ? '#f39c12' : '#ecf0f1' },
      { label: 'ROE',           value: this._v(d.roe, '%'),    sub: ev.evals.roe?.text || '',  color: d.roe >= 15 ? '#2ecc71' : d.roe < 0 ? '#e74c3c' : '#ecf0f1' },
      { label: '52주 최고',      value: this._fmtPrice(d.high52w, curr),
                                 sub: d.high52w && d.price ? '현재 ' + ((d.price - d.high52w) / d.high52w * 100).toFixed(1) + '%' : '' },
      { label: '52주 최저',      value: this._fmtPrice(d.low52w, curr),
                                 sub: d.low52w && d.price ? '+' + ((d.price - d.low52w) / d.low52w * 100).toFixed(1) + '%' : '' },
      { label: '베타',           value: this._v(d.beta),       sub: '시장 대비 변동성' },
      { label: '배당수익률',     value: d.dividendYield ? d.dividendYield + '%' : '없음',
                                 sub: d.dividendYield >= 4 ? '고배당' : d.dividendYield >= 2 ? '보통' : '저배당',
                                 color: d.dividendYield >= 4 ? '#2ecc71' : '#ecf0f1' },
      { label: '발행주식',       value: this._fmtShares(d.sharesOutstanding), sub: '',  small: true },
      { label: '부채비율',       value: this._v(d.debtRatio, '%'), sub: ev.evals.debt?.text || '',
                                 color: d.debtRatio < 100 ? '#2ecc71' : d.debtRatio > 200 ? '#e74c3c' : '#f39c12' },
      { label: '다음 실적 발표', value: d.earningsDate || 'N/A', sub: '',  small: true },
      { label: '애널리스트 목표가', value: analystStr, sub: this._recLabel(d.analystTarget?.recommendation), small: true },
    ];

    const metricsHTML = metrics.map(m => `
      <div class="sv-metric-card">
        <div class="sv-metric-label">${m.label}</div>
        <div class="sv-metric-value${m.small ? ' sv-metric-value--sm' : ''}" style="color:${m.color || '#ecf0f1'}">${m.value}</div>
        <div class="sv-metric-sub">${m.sub}</div>
      </div>`).join('');

    // ── bull / bear ──
    const bullHTML = ev.bulls.map(b =>
      `<div class="sv-point">${b.replace(/^✅\s*/, '')}</div>`).join('');
    const bearHTML = ev.bears.map(b =>
      `<div class="sv-point">${b.replace(/^⚠️\s*/, '')}</div>`).join('');

    // ── news ──
    const newsHTML = (d.news || []).length > 0
      ? (d.news).map((n, i) => `
          <div class="sv-news-item">
            <div class="sv-news-meta">${n.date}${n.publisher ? ' · ' + n.publisher : ''}${i === 0 ? ' <span class="sv-tag sv-tag-neutral">최신</span>' : ''}</div>
            <div class="sv-news-title">${n.url ? `<a href="${n.url}" target="_blank" rel="noopener">${this._esc(n.title)}</a>` : this._esc(n.title)}</div>
          </div>`).join('')
      : '<div class="sv-no-data">최근 뉴스를 불러올 수 없습니다.</div>';

    // ── financials ──
    const finRows = [
      d.revenue    && { label: '매출',    value: d.revenue,    color: '#3498db' },
      d.netIncome  && { label: '순이익',  value: d.netIncome,  color: d.netIncomeRaw >= 0 ? '#2ecc71' : '#e74c3c' },
      d.eps        && { label: 'EPS',     value: `${curr === 'KRW' ? '₩' : '$'}${d.eps}`, color: '#ecf0f1' },
      d.dividendYield && { label: '배당수익률', value: d.dividendYield + '%', color: '#2ecc71' },
    ].filter(Boolean);

    const finHTML = finRows.length ? `
      <div class="sv-section">
        <div class="sv-section-title">재무 요약</div>
        <div class="sv-val-grid">
          ${finRows.map(r => `<div class="sv-val-item"><div class="sv-val-label">${r.label}</div><div class="sv-val-value" style="color:${r.color}">${r.value}</div></div>`).join('')}
        </div>
      </div>` : '';

    const descHTML = d.description ? `
      <div class="sv-section">
        <div class="sv-section-title">기업 개요</div>
        <div class="sv-desc-text">${this._esc(d.description.length > 350 ? d.description.slice(0, 350) + '…' : d.description)}</div>
      </div>` : '';

    const rangeHTML = pos52w !== null ? `
      <div class="sv-section">
        <div class="sv-section-title">52주 가격 범위</div>
        <div class="sv-range-wrap">
          <span class="sv-range-label">${this._fmtPrice(d.low52w, curr)}</span>
          <div class="sv-range-bar">
            <div class="sv-range-fill" style="width:${pos52w}%"></div>
            <div class="sv-range-marker" style="left:${pos52w}%">
              <div class="sv-range-dot"></div>
              <div class="sv-range-dot-label">${pos52w}%</div>
            </div>
          </div>
          <span class="sv-range-label sv-range-label--right">${this._fmtPrice(d.high52w, curr)}</span>
        </div>
        <div class="sv-range-caption">현재가 ${priceStr} · 52주 범위 내 위치 ${pos52w}%${pos52w <= 15 ? ' — 바닥권 근접' : pos52w >= 85 ? ' — 고점 근접' : ''}</div>
      </div>` : '';

    return `
      <div class="sv-root">

        <div class="sv-header">
          <div class="sv-header-top">
            <div class="sv-header-left">
              <div class="sv-ticker-badge">${d.exchange || ''}: ${d.symbol}</div>
              <div class="sv-company-name">${this._esc(d.name)}</div>
              <div class="sv-company-desc">${[d.industry, d.sector].filter(Boolean).map(x => this._esc(x)).join(' · ')}</div>
            </div>
            <div class="sv-price-block">
              <div class="sv-price" style="color:${pc}">${priceStr}</div>
              <div class="sv-price-change" style="color:${pc}">${this._arrow(d.changePct)} ${d.changePct !== null ? Math.abs(d.changePct).toFixed(2) + '%' : ''}</div>
              <div class="sv-price-note">${curr} · 직전 거래일 종가 기준</div>
            </div>
          </div>
        </div>

        <div class="sv-metric-grid">${metricsHTML}</div>

        ${rangeHTML}

        <div class="sv-section">
          <div class="sv-section-title">투자 의견 (규칙 기반 자동 분석)</div>
          <div class="sv-opinion-box">
            <span class="sv-grade-pill" style="background:${gradeColor}22;border:1px solid ${gradeColor}55;color:${gradeColor}">${ev.grade}</span>
            ${opinion}
          </div>
        </div>

        <div class="sv-section">
          <div class="sv-section-title">Bull &amp; Bear 포인트</div>
          <div class="sv-bull-bear">
            <div class="sv-bull-box">
              <div class="sv-side-title sv-bull-title">Bull 포인트 (매수 근거)</div>
              ${bullHTML}
            </div>
            <div class="sv-bear-box">
              <div class="sv-side-title sv-bear-title">Bear 포인트 (위험 요인)</div>
              ${bearHTML}
            </div>
          </div>
        </div>

        ${finHTML}
        ${descHTML}

        <div class="sv-section">
          <div class="sv-section-title">최근 뉴스</div>
          ${newsHTML}
        </div>

        <div class="sv-disclaimer">
          ⚠️ 본 분석은 수치 기반 규칙 알고리즘(If-Then)으로 자동 생성된 것이며, 투자 권유 또는 금융 자문에 해당하지 않습니다.
          모든 투자 결정은 사용자 본인의 판단과 책임 하에 이루어져야 합니다. 데이터 출처: Yahoo Finance.
        </div>

      </div>`;
  },

  _esc(str) {
    if (!str) return '';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  },
};

window.StockView = StockView;
