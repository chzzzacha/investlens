// api/stock.js — Vercel Serverless Function
// Yahoo Finance 데이터를 가져와서 프론트엔드에 전달하는 프록시 API

import yahooFinance from 'yahoo-finance2';

export default async function handler(req, res) {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  try {
    // 쿼리 파라미터에서 종목 심볼 가져오기
    // 예: /api/stock?symbols=005930.KS,000660.KS,AAPL
    const { symbols } = req.query;

    if (!symbols) {
      return res.status(400).json({ 
        error: '종목 심볼을 입력해주세요. 예: /api/stock?symbols=005930.KS,000660.KS' 
      });
    }

    const symbolList = symbols.split(',').map(s => s.trim()).filter(Boolean);
    
    if (symbolList.length === 0 || symbolList.length > 20) {
      return res.status(400).json({ error: '1~20개 종목까지 조회 가능합니다.' });
    }

    // Yahoo Finance에서 데이터 가져오기
    const results = [];

    for (const symbol of symbolList) {
      try {
        const quote = await yahooFinance.quote(symbol);
        
        if (!quote) continue;

        // skills_data_analysis.md 표준 지표에 맞게 매핑
        results.push({
          name: quote.shortName || quote.longName || symbol,
          symbol: symbol,
          price: quote.regularMarketPrice || null,
          marketCap: quote.marketCap ? Math.round(quote.marketCap / 100000000) : null, // 억원 단위
          per: quote.trailingPE ? parseFloat(quote.trailingPE.toFixed(1)) : null,
          pbr: quote.priceToBook ? parseFloat(quote.priceToBook.toFixed(2)) : null,
          roe: null, // Yahoo quote에 직접 ROE가 없으므로 별도 처리
          debtRatio: null,
          high52w: quote.fiftyTwoWeekHigh || null,
          low52w: quote.fiftyTwoWeekLow || null,
          dividendYield: quote.dividendYield ? parseFloat((quote.dividendYield * 100).toFixed(2)) : 0,
          sector: quote.sector || null,
          currency: quote.currency || 'KRW',
          exchange: quote.exchange || ''
        });
      } catch (innerErr) {
        console.error(`Error fetching ${symbol}:`, innerErr.message);
        // 개별 종목 에러는 건너뛰기
      }
    }

    // 추가 재무 데이터 가져오기 (ROE, 부채비율 등)
    for (let i = 0; i < results.length; i++) {
      try {
        const summary = await yahooFinance.quoteSummary(results[i].symbol, {
          modules: ['financialData', 'defaultKeyStatistics']
        });

        if (summary?.financialData) {
          const fd = summary.financialData;
          results[i].roe = fd.returnOnEquity 
            ? parseFloat((fd.returnOnEquity * 100).toFixed(1)) 
            : null;
          results[i].debtRatio = fd.debtToEquity 
            ? parseFloat(fd.debtToEquity.toFixed(1)) 
            : null;
        }
      } catch (summaryErr) {
        // quoteSummary 실패해도 기본 데이터는 유지
        console.error(`Summary error for ${results[i].symbol}:`, summaryErr.message);
      }
    }

    if (results.length === 0) {
      return res.status(404).json({ error: '유효한 종목 데이터를 찾을 수 없습니다.' });
    }

    // 캐싱 (5분)
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
    return res.status(200).json({
      success: true,
      count: results.length,
      timestamp: new Date().toISOString(),
      data: results
    });

  } catch (error) {
    console.error('API Error:', error);
    return res.status(500).json({ error: '서버 오류가 발생했습니다: ' + error.message });
  }
}
