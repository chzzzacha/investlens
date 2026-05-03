// api/detail.js — 단일 종목 상세 분석 (Node.js + yahoo-finance2)
// 기존 api/stock.js와 동일한 런타임. Python/yfinance 대신 이 방식 사용.

import yahooFinance from 'yahoo-finance2';

// 한국 주요 종목 이름 → 티커
const KR = {
  '삼성전자':'005930.KS', '삼전':'005930.KS',
  'sk하이닉스':'000660.KS', '에스케이하이닉스':'000660.KS',
  '현대차':'005380.KS', '현대자동차':'005380.KS',
  '네이버':'035420.KS', 'naver':'035420.KS',
  '카카오':'035720.KS',
  '삼성바이오로직스':'207940.KS', '삼성바이오':'207940.KS',
  'kb금융':'105560.KS',
  '셀트리온':'068270.KS',
  'lg에너지솔루션':'373220.KS', 'lg엔솔':'373220.KS',
  '포스코홀딩스':'005490.KS', '포스코':'005490.KS',
  '신한지주':'055550.KS',
  '하나금융지주':'086790.KS',
  '현대모비스':'012330.KS',
  '삼성sdi':'006400.KS',
  'lg화학':'051910.KS',
  '기아':'000270.KS', '기아차':'000270.KS',
  '카카오뱅크':'323410.KS',
  '크래프톤':'259960.KS',
  '엔씨소프트':'036570.KS',
};

const EXCH = {
  NMS:'NASDAQ', NYQ:'NYSE', KSC:'KRX', KOE:'KOSDAQ',
  ASE:'AMEX', NGM:'NASDAQ', PCX:'NYSE Arca',
};

// yahoo-finance2 는 일부 필드를 { raw, fmt } 객체로 반환하는 경우가 있음
function r(v) {
  if (v == null) return null;
  if (typeof v === 'object' && 'raw' in v) return v.raw;
  return v;
}

function fmtLarge(v, curr) {
  const n = r(v);
  if (n == null) return null;
  const p = curr === 'KRW' ? '₩' : '$';
  const a = Math.abs(n);
  if (a >= 1e12) return `${p}${(n/1e12).toFixed(2)}T`;
  if (a >= 1e9)  return `${p}${(n/1e9).toFixed(2)}B`;
  if (a >= 1e6)  return `${p}${(n/1e6).toFixed(2)}M`;
  if (a >= 1e3)  return `${p}${(n/1e3).toFixed(1)}K`;
  return `${p}${n.toFixed(0)}`;
}

function fmtMktCap(v, curr) {
  const n = r(v);
  if (n == null) return null;
  const p = curr === 'KRW' ? '₩' : '$';
  if (n >= 1e12) return `${p}${(n/1e12).toFixed(2)}T`;
  if (n >= 1e9)  return `${p}${(n/1e9).toFixed(2)}B`;
  if (n >= 1e6)  return `${p}${(n/1e6).toFixed(2)}M`;
  return `${p}${n.toFixed(0)}`;
}

async function resolveSymbol(query) {
  const key = query.trim().toLowerCase().replace(/\s+/g, '');

  // 1. 한국어 이름 테이블
  if (KR[key]) return KR[key];

  // 2. 입력값 그대로 티커로 시도
  const upper = query.trim().toUpperCase().replace(/\s+/g, '');
  try {
    const q = await yahooFinance.quote(upper, {}, { validateResult: false });
    if (q && q.regularMarketPrice) return upper;
  } catch (_) {}

  // 3. 이름 검색 (yahoo-finance2 search)
  try {
    const res = await yahooFinance.search(query, { quotesCount: 5, newsCount: 0 });
    const eq = (res.quotes || []).find(q => q.quoteType === 'EQUITY');
    if (eq) return eq.symbol;
    if (res.quotes && res.quotes.length > 0) return res.quotes[0].symbol;
  } catch (_) {}

  return upper;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const query = (req.query.q || req.query.symbol || '').trim();
  if (!query) {
    return res.status(400).json({ success: false, error: '종목명 또는 심볼을 입력해주세요.' });
  }

  try {
    const symbol = await resolveSymbol(query);

    // 병렬 fetch (allSettled → 일부 실패해도 결과 반환)
    const [quoteRes, summaryRes, newsRes] = await Promise.allSettled([
      yahooFinance.quote(symbol, {}, { validateResult: false }),
      yahooFinance.quoteSummary(symbol, {
        modules: ['assetProfile', 'defaultKeyStatistics', 'financialData', 'summaryDetail', 'calendarEvents'],
      }, { validateResult: false }),
      yahooFinance.search(symbol, { quotesCount: 0, newsCount: 5 }, { validateResult: false }),
    ]);

    const q  = quoteRes.status   === 'fulfilled' ? quoteRes.value   : null;
    const sm = summaryRes.status === 'fulfilled' ? summaryRes.value : {};
    const nr = newsRes.status    === 'fulfilled' ? newsRes.value    : {};

    if (!q || !q.regularMarketPrice) {
      return res.status(404).json({
        success: false,
        error: `'${query}' 종목을 찾을 수 없습니다. 정확한 이름이나 티커를 입력해주세요.`,
      });
    }

    const fd  = sm.financialData        || {};
    const ks  = sm.defaultKeyStatistics || {};
    const sd  = sm.summaryDetail        || {};
    const ap  = sm.assetProfile         || {};
    const ce  = sm.calendarEvents       || {};
    const cur = q.currency || 'USD';

    // ROE (소수 → 퍼센트 변환)
    let roe = null;
    const roeRaw = r(fd.returnOnEquity);
    if (roeRaw != null) {
      roe = parseFloat((Math.abs(roeRaw) <= 1 ? roeRaw * 100 : roeRaw).toFixed(1));
    }

    // 배당수익률
    let divYield = 0;
    const dyRaw = r(sd.dividendYield) ?? r(q.dividendYield);
    if (dyRaw != null) {
      const dv = parseFloat(dyRaw);
      divYield = parseFloat((dv > 1 ? dv : dv * 100).toFixed(2));
    }

    // 애널리스트 목표가
    let analystTarget = null;
    const tMean = r(fd.targetMeanPrice);
    if (tMean) {
      analystTarget = {
        low:  r(fd.targetLowPrice)  != null ? parseFloat(r(fd.targetLowPrice).toFixed(2))  : null,
        mean: parseFloat(tMean.toFixed(2)),
        high: r(fd.targetHighPrice) != null ? parseFloat(r(fd.targetHighPrice).toFixed(2)) : null,
        recommendation: fd.recommendationKey || '',
      };
    }

    // 다음 실적발표일
    let earningsDate = null;
    try {
      const dates = ce.earnings?.earningsDate;
      if (dates && dates.length > 0) {
        const d = dates[0];
        earningsDate = (d instanceof Date ? d : new Date(d)).toISOString().slice(0, 10);
      }
    } catch (_) {}

    // 뉴스
    const news = (nr.news || []).slice(0, 5).map(n => ({
      title:     n.title || '',
      publisher: n.publisher || '',
      url:       n.link || '',
      date:      n.providerPublishTime
                   ? new Date(n.providerPublishTime * 1000).toISOString().slice(0, 10)
                   : '',
    })).filter(n => n.title);

    const netIncomeRaw = r(fd.netIncomeToCommon);

    const data = {
      name:     q.longName || q.shortName || symbol,
      symbol,
      exchange: EXCH[q.exchange] || q.exchange || '',
      currency: cur,

      price:     parseFloat(q.regularMarketPrice.toFixed(4)),
      prevClose: q.regularMarketPreviousClose ? parseFloat(q.regularMarketPreviousClose.toFixed(4)) : null,
      change:    q.regularMarketChange    ? parseFloat(q.regularMarketChange.toFixed(4))    : null,
      changePct: q.regularMarketChangePercent ? parseFloat(q.regularMarketChangePercent.toFixed(2)) : null,

      marketCap: fmtMktCap(q.marketCap, cur),
      per:       q.trailingPE ? parseFloat(q.trailingPE.toFixed(1)) : (q.forwardPE ? parseFloat(q.forwardPE.toFixed(1)) : null),
      pbr:       q.priceToBook ? parseFloat(q.priceToBook.toFixed(2)) : null,
      roe,
      debtRatio: r(fd.debtToEquity) != null ? parseFloat(r(fd.debtToEquity).toFixed(1)) : null,

      high52w:  q.fiftyTwoWeekHigh ? parseFloat(q.fiftyTwoWeekHigh.toFixed(4)) : null,
      low52w:   q.fiftyTwoWeekLow  ? parseFloat(q.fiftyTwoWeekLow.toFixed(4))  : null,
      beta:     r(ks.beta) != null ? parseFloat(r(ks.beta).toFixed(2)) : (q.beta ? parseFloat(q.beta.toFixed(2)) : null),

      sharesOutstanding: r(ks.sharesOutstanding) || q.sharesOutstanding || null,
      dividendYield: divYield,

      revenue:      fmtLarge(r(fd.totalRevenue), cur),
      netIncome:    fmtLarge(netIncomeRaw, cur),
      netIncomeRaw: netIncomeRaw,
      eps:          q.epsTrailingTwelveMonths ? parseFloat(q.epsTrailingTwelveMonths.toFixed(2)) : null,

      earningsDate,
      analystTarget,

      sector:      ap.sector   || q.sector   || null,
      industry:    ap.industry || q.industry || null,
      description: ap.longBusinessSummary || null,
      news,
    };

    res.setHeader('Cache-Control', 's-maxage=180, stale-while-revalidate=360');
    return res.status(200).json({ success: true, data });

  } catch (err) {
    console.error('[detail] error:', err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
}
