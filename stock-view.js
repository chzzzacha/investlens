// stock-view.js — 단일 종목 인포그래픽 뷰

const StockView = {

  render(containerId, data) {
    const el = document.getElementById(containerId);
    if (!el || !data) return;
    const ev = InsightEngine.evaluateStock(data);
    el.innerHTML = this._build(data, ev);
  },

  // ── 포맷 헬퍼 ──────────────────────────────────────────────

  _esc(s) {
    return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  },
  _pc(pct) { return (pct >= 0) ? '#2ecc71' : '#e74c3c'; },
  _arrow(pct) { return (pct >= 0) ? '▲' : '▼'; },

  _fmtPrice(val, curr) {
    if (!val) return 'N/A';
    const sym = curr === 'KRW' ? '₩' : '$';
    return sym + Number(val).toLocaleString(undefined, {
      maximumFractionDigits: curr === 'KRW' ? 0 : 2,
    });
  },

  _fmtShares(n) {
    if (!n) return 'N/A';
    if (n >= 1e9) return (n / 1e9).toFixed(2) + 'B주';
    if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M주';
    return Number(n).toLocaleString() + '주';
  },

  _gradeColor(g) {
    return { A:'#2ecc71','B+':'#27ae60',B:'#3498db',C:'#f39c12',D:'#e74c3c' }[g] || '#888';
  },

  _evalColor(status) {
    return { positive:'#2ecc71', neutral:'#3498db', warning:'#f39c12', negative:'#e74c3c' }[status] || '#888';
  },

  _recLabel(r) {
    return { buy:'매수', strong_buy:'강력매수', hold:'보유', sell:'매도', underperform:'비중축소' }[(r||'').toLowerCase()] || r || '';
  },

  // ── 게이지 바 (value/max, 낮을수록 좋은 지표용) ──────────────

  _gaugeBar(pct, color) {
    const fill = Math.max(2, Math.min(98, pct));
    return `
      <div class="kv-gauge-track">
        <div class="kv-gauge-fill" style="width:${fill}%;background:${color};"></div>
      </div>`;
  },

  // PER: 0~50+ 범위, 낮을수록 좋음 (단, 음수=적자)
  _perGauge(per) {
    if (per === null || per === undefined) return this._gaugeBar(0, '#444');
    if (per < 0) return this._gaugeBar(98, '#e74c3c'); // 적자 = 최악
    const pct = Math.min(98, (per / 50) * 100);
    const c = per < 10 ? '#2ecc71' : per <= 25 ? '#3498db' : '#f39c12';
    return this._gaugeBar(pct, c);
  },

  // PBR: 0~6+ 범위, 낮을수록 좋음
  _pbrGauge(pbr) {
    if (pbr === null || pbr === undefined) return this._gaugeBar(0, '#444');
    const pct = Math.min(98, (pbr / 6) * 100);
    const c = pbr < 1 ? '#2ecc71' : pbr <= 3 ? '#3498db' : '#f39c12';
    return this._gaugeBar(pct, c);
  },

  // ROE: -30~+30% 범위, 높을수록 좋음 → 반전
  _roeGauge(roe) {
    if (roe === null || roe === undefined) return this._gaugeBar(0, '#444');
    const pct = Math.min(98, Math.max(2, ((roe + 30) / 60) * 100));
    const c = roe >= 15 ? '#2ecc71' : roe >= 0 ? '#f39c12' : '#e74c3c';
    // ROE는 높을수록 좋으므로 fill 방향 반전: right-to-left
    const fill = Math.max(2, Math.min(98, pct));
    return `
      <div class="kv-gauge-track">
        <div class="kv-gauge-fill kv-gauge-rtl" style="width:${fill}%;background:${c};"></div>
      </div>`;
  },

  // 부채비율: 0~300+ 범위, 낮을수록 좋음
  _debtGauge(debt) {
    if (debt === null || debt === undefined) return this._gaugeBar(0, '#444');
    const pct = Math.min(98, (debt / 300) * 100);
    const c = debt < 100 ? '#2ecc71' : debt <= 200 ? '#f39c12' : '#e74c3c';
    return this._gaugeBar(pct, c);
  },

  // ── 4대 핵심 지표 카드 ─────────────────────────────────────

  _keyMetrics(d, ev) {
    const curr = d.currency;
    const cards = [
      {
        label: 'PER',
        value: d.per !== null && d.per !== undefined ? d.per + '배' : 'N/A',
        status: ev.evals.per?.status,
        badge: ev.evals.per?.text || '-',
        desc: d.per === null ? '데이터 없음'
              : d.per < 0 ? '순이익 적자 — PER 산출 불가'
              : d.per < 10 ? '10배 미만 저평가 구간'
              : d.per <= 25 ? '10~25배 적정 밸류에이션'
              : '25배 초과 고평가 구간',
        gauge: this._perGauge(d.per),
        ticks: ['저평가<10', '적정 10~25', '고평가>25'],
      },
      {
        label: 'PBR',
        value: d.pbr !== null && d.pbr !== undefined ? d.pbr + '배' : 'N/A',
        status: ev.evals.pbr?.status,
        badge: ev.evals.pbr?.text || '-',
        desc: d.pbr === null ? '데이터 없음'
              : d.pbr < 1 ? '순자산 가치 이하 거래 중'
              : d.pbr <= 3 ? '1~3배 적정 수준'
              : '3배 초과 — 프리미엄 과다',
        gauge: this._pbrGauge(d.pbr),
        ticks: ['저평가<1', '적정 1~3', '고평가>3'],
      },
      {
        label: 'ROE',
        value: d.roe !== null && d.roe !== undefined ? d.roe + '%' : 'N/A',
        status: ev.evals.roe?.status,
        badge: ev.evals.roe?.text || '-',
        desc: d.roe === null ? '데이터 없음'
              : d.roe >= 15 ? '15%+ 우수한 자본 효율성'
              : d.roe >= 10 ? '10~15% 양호한 수익성'
              : d.roe >= 0 ? '10% 미만 — 개선 여지 있음'
              : '음수 — 자본 잠식 또는 순손실',
        gauge: this._roeGauge(d.roe),
        ticks: ['적자', '보통 0~10', '양호 10~15', '우수>15'],
      },
      {
        label: '부채비율',
        value: d.debtRatio !== null && d.debtRatio !== undefined ? d.debtRatio + '%' : 'N/A',
        status: ev.evals.debt?.status,
        badge: ev.evals.debt?.text || '-',
        desc: d.debtRatio === null ? '데이터 없음'
              : d.debtRatio < 100 ? '100% 미만 — 재무 안정적'
              : d.debtRatio <= 200 ? '100~200% — 레버리지 주의'
              : '200% 초과 — 재무 리스크 높음',
        gauge: this._debtGauge(d.debtRatio),
        ticks: ['안정<100', '주의 100~200', '위험>200'],
      },
    ];

    return cards.map(c => {
      const color = this._evalColor(c.status);
      return `
        <div class="kv-card" style="border-top:3px solid ${color}20;box-shadow:0 0 0 1px ${color}18">
          <div class="kv-top">
            <span class="kv-label">${c.label}</span>
            <span class="kv-badge" style="background:${color}22;color:${color}">${c.badge}</span>
          </div>
          <div class="kv-value" style="color:${color}">${c.value}</div>
          ${c.gauge}
          <div class="kv-ticks">
            ${c.ticks.map(t => `<span>${t}</span>`).join('')}
          </div>
          <div class="kv-desc">${c.desc}</div>
        </div>`;
    }).join('');
  },

  // ── 투자 의견 텍스트 ────────────────────────────────────────

  _opinion(d, ev) {
    const { grade, evals } = ev;
    const gradeDesc = {
      A:'우수한 투자 후보', 'B+':'긍정적 투자 후보',
      B:'적정 수준', C:'주의가 필요', D:'고위험·투기적',
    };
    const pts = [`종합 등급 ${grade} — ${gradeDesc[grade] || ''}`];
    if (evals.per?.status === 'positive')  pts.push(`PER ${d.per}배 저평가`);
    else if (evals.per?.status === 'negative') pts.push('순이익 적자');
    else if (evals.per?.status === 'warning')  pts.push(`PER ${d.per}배 고평가`);
    if (evals.roe?.status === 'positive')  pts.push(`ROE ${d.roe}% 우수`);
    else if (evals.roe?.status === 'negative') pts.push('ROE 음수');
    if (evals.pbr?.status === 'positive')  pts.push(`PBR ${d.pbr}배 저평가`);
    if (evals.debt?.status === 'negative') pts.push(`부채비율 ${d.debtRatio}% 위험`);
    else if (evals.debt?.status === 'positive') pts.push(`부채비율 ${d.debtRatio}% 안정`);
    if (d.analystTarget?.mean && d.price) {
      const up = ((d.analystTarget.mean - d.price) / d.price * 100).toFixed(1);
      pts.push(`애널리스트 목표가 대비 ${up >= 0 ? '+' : ''}${up}%`);
    }
    return pts.join(' · ');
  },

  // ── 메인 HTML 빌더 ─────────────────────────────────────────

  _build(d, ev) {
    const curr = d.currency;
    const priceStr = this._fmtPrice(d.price, curr);
    const pc = d.changePct !== null ? this._pc(d.changePct) : '#e0e0e0';
    const gradeColor = this._gradeColor(ev.grade);
    const cs = curr === 'KRW' ? '₩' : '$';

    let pos52w = null;
    if (d.price && d.high52w && d.low52w && d.high52w !== d.low52w) {
      pos52w = Math.max(0, Math.min(100, Math.round(
        (d.price - d.low52w) / (d.high52w - d.low52w) * 100
      )));
    }

    const analystStr = d.analystTarget?.mean
      ? `${this._fmtPrice(d.analystTarget.low, curr)} ~ ${this._fmtPrice(d.analystTarget.high, curr)}`
      : 'N/A';

    // 보조 지표 카드 (6개)
    const secondaryCards = [
      { label: '시가총액',        val: d.marketCap || 'N/A',          sub: d.sector || '' },
      { label: '52주 최고',       val: this._fmtPrice(d.high52w, curr),
        sub: d.high52w && d.price ? '현재 ' + ((d.price - d.high52w)/d.high52w*100).toFixed(1) + '%' : '' },
      { label: '52주 최저',       val: this._fmtPrice(d.low52w, curr),
        sub: d.low52w && d.price ? '+' + ((d.price - d.low52w)/d.low52w*100).toFixed(1) + '%' : '' },
      { label: '베타',            val: d.beta ?? 'N/A',               sub: '시장 대비 변동성' },
      { label: '배당수익률',      val: d.dividendYield ? d.dividendYield + '%' : '없음',
        sub: d.dividendYield >= 4 ? '고배당' : d.dividendYield >= 2 ? '보통' : '저배당' },
      { label: '애널리스트 목표가', val: analystStr,
        sub: this._recLabel(d.analystTarget?.recommendation), small: true },
      { label: '발행주식',        val: this._fmtShares(d.sharesOutstanding), sub: '', small: true },
      { label: '다음 실적 발표',  val: d.earningsDate || 'N/A',        sub: '', small: true },
    ].map(c => `
      <div class="sv-mini-card">
        <div class="sv-mini-label">${c.label}</div>
        <div class="sv-mini-value${c.small ? ' sv-mini-sm' : ''}">${c.val}</div>
        <div class="sv-mini-sub">${c.sub}</div>
      </div>`).join('');

    // 52주 range bar
    const rangeHTML = pos52w !== null ? `
      <div class="sv-section">
        <div class="sv-section-title">52주 가격 범위</div>
        <div class="sv-range-wrap">
          <span class="sv-range-lbl">${this._fmtPrice(d.low52w, curr)}</span>
          <div class="sv-range-bar">
            <div class="sv-range-fill" style="width:${pos52w}%"></div>
            <div class="sv-range-marker" style="left:${pos52w}%">
              <div class="sv-range-dot"></div>
              <div class="sv-range-dot-lbl">${pos52w}%</div>
            </div>
          </div>
          <span class="sv-range-lbl sv-range-lbl-r">${this._fmtPrice(d.high52w, curr)}</span>
        </div>
        <div class="sv-range-caption">현재 ${priceStr} · 52주 범위 내 ${pos52w}% 위치${pos52w <= 15 ? ' — 바닥권 근접' : pos52w >= 85 ? ' — 고점권 근접' : ''}</div>
      </div>` : '';

    // 재무 요약
    const finItems = [
      d.revenue   && { label:'매출',    val:d.revenue,    color:'#3498db' },
      d.netIncome && { label:'순이익',   val:d.netIncome,  color: d.netIncomeRaw >= 0 ? '#2ecc71' : '#e74c3c' },
      d.eps       && { label:'EPS',     val:`${cs}${d.eps}`, color:'#ecf0f1' },
      d.dividendYield && { label:'배당수익률', val:d.dividendYield+'%', color:'#2ecc71' },
    ].filter(Boolean);

    const finHTML = finItems.length ? `
      <div class="sv-section">
        <div class="sv-section-title">재무 요약</div>
        <div class="sv-fin-grid">
          ${finItems.map(f => `
            <div class="sv-fin-item">
              <div class="sv-fin-label">${f.label}</div>
              <div class="sv-fin-value" style="color:${f.color}">${f.val}</div>
            </div>`).join('')}
        </div>
      </div>` : '';

    const descHTML = d.description ? `
      <div class="sv-section">
        <div class="sv-section-title">기업 개요</div>
        <div class="sv-desc">${this._esc(d.description.length > 350 ? d.description.slice(0,350) + '…' : d.description)}</div>
      </div>` : '';

    // 뉴스
    const newsHTML = (d.news || []).length
      ? d.news.map((n, i) => `
          <div class="sv-news-item">
            <div class="sv-news-meta">${n.date}${n.publisher ? ' · ' + this._esc(n.publisher) : ''}${i===0?' <span class="sv-news-tag">최신</span>':''}</div>
            <div class="sv-news-title">${n.url
              ? `<a href="${n.url}" target="_blank" rel="noopener">${this._esc(n.title)}</a>`
              : this._esc(n.title)}</div>
          </div>`).join('')
      : '<div class="sv-no-data">뉴스를 불러올 수 없습니다.</div>';

    return `
      <div class="sv-root">

        <!-- 헤더 -->
        <div class="sv-header">
          <div class="sv-header-inner">
            <div>
              <div class="sv-ticker-badge">${this._esc(d.exchange)}: ${this._esc(d.symbol)}</div>
              <div class="sv-co-name">${this._esc(d.name)}</div>
              <div class="sv-co-desc">${[d.industry, d.sector].filter(Boolean).map(x=>this._esc(x)).join(' · ')}</div>
            </div>
            <div class="sv-price-block">
              <div class="sv-price" style="color:${pc}">${priceStr}</div>
              <div class="sv-price-chg" style="color:${pc}">${d.changePct !== null ? this._arrow(d.changePct)+' '+Math.abs(d.changePct).toFixed(2)+'%' : ''}</div>
              <div class="sv-price-note">${curr} · 직전 거래일 종가</div>
            </div>
          </div>
        </div>

        <!-- 4대 핵심 지표 (게이지 포함) -->
        <div class="sv-section">
          <div class="sv-section-title">핵심 투자 지표</div>
          <div class="kv-grid">${this._keyMetrics(d, ev)}</div>
        </div>

        <!-- 보조 지표 -->
        <div class="sv-section">
          <div class="sv-section-title">시장 정보</div>
          <div class="sv-mini-grid">${secondaryCards}</div>
        </div>

        ${rangeHTML}

        <!-- 투자 의견 + Bull/Bear -->
        <div class="sv-section">
          <div class="sv-section-title">투자 의견 (규칙 기반 자동 분석)</div>
          <div class="sv-opinion">
            <span class="sv-grade-pill" style="background:${gradeColor}22;border:1px solid ${gradeColor}44;color:${gradeColor}">${ev.grade}</span>
            ${this._opinion(d, ev)}
          </div>
          <div class="sv-bb">
            <div class="sv-bull">
              <div class="sv-bb-title sv-bull-t">Bull 포인트</div>
              ${ev.bulls.map(b=>`<div class="sv-pt sv-bull-pt">${b.replace(/^✅\s*/,'')}</div>`).join('')}
            </div>
            <div class="sv-bear">
              <div class="sv-bb-title sv-bear-t">Bear 포인트</div>
              ${ev.bears.map(b=>`<div class="sv-pt sv-bear-pt">${b.replace(/^⚠️\s*/,'')}</div>`).join('')}
            </div>
          </div>
        </div>

        ${finHTML}
        ${descHTML}

        <!-- 뉴스 -->
        <div class="sv-section">
          <div class="sv-section-title">최근 뉴스</div>
          ${newsHTML}
        </div>

        <!-- 면책 -->
        <div class="sv-disclaimer">
          ⚠️ 본 분석은 수치 기반 규칙 알고리즘으로 자동 생성된 것이며 투자 권유가 아닙니다.
          데이터 출처: Yahoo Finance · InvestLens는 투자 결과에 법적 책임을 지지 않습니다.
        </div>

      </div>`;
  },
};

window.StockView = StockView;
