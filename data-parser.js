// data-parser.js

const DEMO_DATA = [
  { "name": "삼성전자", "price": 72000, "marketCap": 4300000, "per": 12.5, "pbr": 1.3, "roe": 15.2, "debtRatio": 37, "high52w": 85000, "low52w": 59000, "dividendYield": 2.1, "sector": "IT/반도체" },
  { "name": "SK하이닉스", "price": 178000, "marketCap": 1290000, "per": 8.7, "pbr": 1.8, "roe": 22.5, "debtRatio": 45, "high52w": 220000, "low52w": 130000, "dividendYield": 1.2, "sector": "IT/반도체" },
  { "name": "현대차", "price": 245000, "marketCap": 530000, "per": 5.2, "pbr": 0.6, "roe": 13.8, "debtRatio": 180, "high52w": 290000, "low52w": 175000, "dividendYield": 4.5, "sector": "자동차" },
  { "name": "NAVER", "price": 210000, "marketCap": 340000, "per": 32.1, "pbr": 1.5, "roe": 8.2, "debtRatio": 55, "high52w": 260000, "low52w": 180000, "dividendYield": 0.5, "sector": "IT/플랫폼" },
  { "name": "카카오", "price": 48000, "marketCap": 210000, "per": 45.3, "pbr": 2.1, "roe": 4.7, "debtRatio": 72, "high52w": 75000, "low52w": 38000, "dividendYield": 0, "sector": "IT/플랫폼" },
  { "name": "셀트리온", "price": 185000, "marketCap": 250000, "per": 28.5, "pbr": 3.2, "roe": 11.5, "debtRatio": 25, "high52w": 210000, "low52w": 145000, "dividendYield": 0.3, "sector": "바이오" },
  { "name": "KB금융", "price": 82000, "marketCap": 330000, "per": 6.8, "pbr": 0.5, "roe": 9.5, "debtRatio": 1520, "high52w": 95000, "low52w": 58000, "dividendYield": 5.2, "sector": "금융" },
  { "name": "포스코홀딩스", "price": 320000, "marketCap": 270000, "per": 7.2, "pbr": 0.4, "roe": 6.1, "debtRatio": 68, "high52w": 450000, "low52w": 280000, "dividendYield": 3.8, "sector": "철강" }
];

const ALIAS_MAP = {
  'name': ['종목명', '종목', 'name', 'ticker', 'symbol', 'stock', '기업명', '회사명', 'etf명'],
  'price': ['현재가', 'price', 'close', '종가', 'current', 'nav'],
  'marketCap': ['시가총액', 'market cap', 'marketcap', '시총'],
  'per': ['per', '주가수익비율', 'p/e', 'pe ratio', 'price earning'],
  'pbr': ['pbr', '주가순자산비율', 'p/b', 'pb ratio', 'price book'],
  'roe': ['roe', '자기자본이익률', 'return on equity'],
  'debtRatio': ['부채비율', 'debt ratio', 'debt', '부채', 'leverage'],
  'high52w': ['52주최고', '52주 최고', '52w high', '52weekhigh', 'high52', '최고가'],
  'low52w': ['52주최저', '52주 최저', '52w low', '52weeklow', 'low52', '최저가'],
  'dividendYield': ['배당수익률', '배당률', 'dividend yield', 'dividend', 'div yield'],
  'sector': ['섹터', 'sector', '업종', 'industry'],
  'weight': ['비중', 'weight', 'allocation', '편입비', '비율'],
  'avgPrice': ['매수가', 'avg price', 'average price', '평균매수가', '매입가', 'cost'],
  'return1m': ['1개월', '1m return', '1m', '1month'],
  'return3m': ['3개월', '3m return', '3m', '3month'],
  'return1y': ['1년', '1y return', '1y', '1year', '연간'],
  'expenseRatio': ['총보수', '보수', 'expense ratio', 'expense', '운용보수', 'ter'],
  'trackingError': ['추적오차', 'tracking error', 'tracking'],
  'aum': ['순자산', 'aum', '순자산총액', '자산규모']
};

class DataParser {
  static parseFile(file, onComplete, onError) {
    if (file.name.endsWith('.json')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const json = JSON.parse(e.target.result);
          this.processParsedData(json, onComplete, onError);
        } catch (err) {
          onError("JSON 파싱 에러: " + err.message);
        }
      };
      reader.readAsText(file);
    } else if (file.name.endsWith('.csv')) {
      // 1차 시도: UTF-8
      Papa.parse(file, {
        header: true,
        dynamicTyping: false,
        skipEmptyLines: true,
        encoding: "UTF-8",
        complete: (results) => {
          // 한글 깨짐 확인 (대충  문자가 있는지 체크)
          const rawStr = JSON.stringify(results.data);
          if (rawStr.includes('')) {
            // 2차 시도: EUC-KR
            console.log("UTF-8 파싱 중 깨진 문자 발견, EUC-KR로 재시도합니다.");
            Papa.parse(file, {
              header: true,
              dynamicTyping: false,
              skipEmptyLines: true,
              encoding: "EUC-KR",
              complete: (res) => this.processParsedData(res.data, onComplete, onError),
              error: (err) => onError("CSV 파싱 에러: " + err.message)
            });
          } else {
            this.processParsedData(results.data, onComplete, onError);
          }
        },
        error: (err) => onError("CSV 파싱 에러: " + err.message)
      });
    } else {
      onError("지원하지 않는 파일 형식입니다. CSV 또는 JSON을 업로드해주세요.");
    }
  }

  static processParsedData(rawData, onComplete, onError) {
    if (!rawData || rawData.length === 0) {
      onError("업로드된 데이터에 유효한 항목이 없습니다.");
      return;
    }

    const mapping = this.fuzzyMatchColumns(Object.keys(rawData[0]));
    
    // 최소 필수 컬럼 확인 (name 등 표준 지표가 2개 이상 매핑되었는지)
    const mappedKeysCount = Object.keys(mapping).length;
    if (mappedKeysCount < 2) {
      onError("데이터 형식을 인식할 수 없습니다. 컬럼명이 올바른지 확인하세요.");
      return;
    }

    // 데이터 매핑 및 정제
    let standardizedData = rawData.map(row => {
      let newRow = {};
      for (const [standardKey, originalKey] of Object.entries(mapping)) {
        newRow[standardKey] = this.sanitizeValue(row[originalKey], standardKey);
      }
      return newRow;
    });

    // 가격이 없는 row 제거
    standardizedData = standardizedData.filter(row => row.price != null || row.name != null);
    
    if (standardizedData.length === 0) {
      onError("정제 후 유효한 데이터가 없습니다.");
      return;
    }

    const dataType = this.detectDataType(mapping);

    onComplete({
      type: dataType,
      data: standardizedData
    });
  }

  static fuzzyMatchColumns(columns) {
    const mapping = {}; // { standardKey: originalKey }
    const usedOriginals = new Set();

    columns.forEach(col => {
      const colLower = col.toLowerCase().trim().replace(/[\s_]/g, '');
      let matched = false;

      for (const [standardKey, aliases] of Object.entries(ALIAS_MAP)) {
        if (mapping[standardKey]) continue; // 이미 매핑됨

        for (const alias of aliases) {
          const aliasLower = alias.toLowerCase().replace(/[\s_]/g, '');
          if (colLower.includes(aliasLower)) {
            mapping[standardKey] = col;
            usedOriginals.add(col);
            matched = true;
            break;
          }
        }
        if (matched) break;
      }
    });

    console.log("컬럼 매핑 결과:", mapping);
    return mapping;
  }

  static sanitizeValue(val, key) {
    if (val === null || val === undefined || val === '') return null;
    
    if (typeof val === 'string') {
      const vStr = val.trim();
      if (['n/a', '-', '없음', 'null'].includes(vStr.toLowerCase())) return null;

      // name이나 sector 등 문자열인 경우 그대로 반환
      if (['name', 'sector'].includes(key)) return vStr;

      // 숫자 필드 정제
      let numStr = vStr.replace(/,/g, '').replace(/[₩$%]/g, '').trim();
      let num = parseFloat(numStr);
      if (isNaN(num)) return null;
      return num;
    }
    
    // 숫자인 경우
    if (typeof val === 'number') {
      if (isNaN(val)) return null;
      return val;
    }

    return null;
  }

  static detectDataType(mapping) {
    const keys = Object.keys(mapping);
    if (keys.includes('weight') && keys.includes('avgPrice')) {
      return 'portfolio';
    } else if (keys.includes('expenseRatio') || keys.includes('trackingError')) {
      return 'etf';
    } else if (keys.includes('per') || keys.includes('pbr') || keys.includes('roe')) {
      return 'stock';
    }
    return 'general';
  }

  static getTemplateCSVContent() {
    return "\uFEFF종목명,현재가,시가총액,PER,PBR,ROE,부채비율,52주최고,52주최저,배당수익률,섹터\n삼성전자,72000,4300000,12.5,1.3,15.2,37,85000,59000,2.1,IT";
  }
}

window.DataParser = DataParser;
window.DEMO_DATA = DEMO_DATA;

// demo_data.json 파일이 있으면 불러오고, 없으면 하드코딩 DEMO_DATA 사용
window.loadDemoData = async function() {
  try {
    const response = await fetch('./demo_data.json');
    if (!response.ok) throw new Error('demo_data.json not found');
    const data = await response.json();
    if (data && data.length > 0) {
      console.log(`✅ demo_data.json에서 ${data.length}개 종목 로드 완료 (Yahoo Finance 실제 데이터)`);
      return data;
    }
    throw new Error('empty data');
  } catch (e) {
    console.log('⚠️ demo_data.json 없음 → 내장 데모 데이터를 사용합니다.');
    return DEMO_DATA;
  }
};
