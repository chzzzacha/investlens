// insight-engine.js

class InsightEngine {
  
  static evaluateStock(row) {
    const evalData = {
      ...row,
      scores: { total: 0 },
      evals: {}
    };

    // PER
    if (row.per !== null && row.per !== undefined) {
      if (row.per < 0) {
        evalData.scores.per = -2;
        evalData.evals.per = { status: 'negative', text: '적자', reason: `PER < 0 → 순이익 적자로 수익성 미확보` };
      } else if (row.per < 10) {
        evalData.scores.per = 3;
        evalData.evals.per = { status: 'positive', text: '저평가', reason: `PER ${row.per} < 10 → 시장 대비 저평가 구간` };
      } else if (row.per <= 25) {
        evalData.scores.per = 1;
        evalData.evals.per = { status: 'neutral', text: '적정', reason: `PER ${row.per}는 10~25 구간 → 적정 밸류에이션` };
      } else {
        evalData.scores.per = -1;
        evalData.evals.per = { status: 'warning', text: '고평가', reason: `PER ${row.per} > 25 → 고평가 구간, 성장성 입증 필요` };
      }
      evalData.scores.total += evalData.scores.per;
    } else {
      evalData.evals.per = { status: 'none', text: '데이터 없음', reason: '데이터 미제공' };
    }

    // PBR
    if (row.pbr !== null && row.pbr !== undefined) {
      if (row.pbr < 1) {
        evalData.scores.pbr = 2;
        evalData.evals.pbr = { status: 'positive', text: '저평가', reason: `PBR ${row.pbr} < 1 → 순자산 가치보다 낮게 거래 중` };
      } else if (row.pbr <= 3) {
        evalData.scores.pbr = 1;
        evalData.evals.pbr = { status: 'neutral', text: '적정', reason: `PBR ${row.pbr}는 1~3 → 적정 수준` };
      } else {
        evalData.scores.pbr = -1;
        evalData.evals.pbr = { status: 'warning', text: '고평가', reason: `PBR ${row.pbr} > 3 → 순자산 대비 프리미엄 과다` };
      }
      evalData.scores.total += evalData.scores.pbr;
    } else {
      evalData.evals.pbr = { status: 'none', text: '-', reason: '데이터 미제공' };
    }

    // ROE
    if (row.roe !== null && row.roe !== undefined) {
      if (row.roe >= 15) {
        evalData.scores.roe = 3;
        evalData.evals.roe = { status: 'positive', text: '우수', reason: `ROE ${row.roe}% ≥ 15% → 우수한 자본 활용 효율` };
      } else if (row.roe >= 10) {
        evalData.scores.roe = 1;
        evalData.evals.roe = { status: 'neutral', text: '양호', reason: `ROE ${row.roe}%는 10~15% → 양호한 수익성` };
      } else if (row.roe >= 0) {
        evalData.scores.roe = -1;
        evalData.evals.roe = { status: 'warning', text: '보통', reason: `ROE ${row.roe}% < 10% → 수익성 개선 여지 존재` };
      } else {
        evalData.scores.roe = -3;
        evalData.evals.roe = { status: 'negative', text: '적자', reason: `ROE 음수 → 자본 잠식 또는 당기순손실` };
      }
      evalData.scores.total += evalData.scores.roe;
    } else {
      evalData.evals.roe = { status: 'none', text: '-', reason: '데이터 미제공' };
    }

    // 부채비율
    if (row.debtRatio !== null && row.debtRatio !== undefined) {
      if (row.debtRatio < 100) {
        evalData.scores.debt = 2;
        evalData.evals.debt = { status: 'positive', text: '안정', reason: `부채비율 ${row.debtRatio}% < 100% → 재무 안정적` };
      } else if (row.debtRatio <= 200) {
        evalData.scores.debt = 0;
        evalData.evals.debt = { status: 'warning', text: '주의', reason: `부채비율 ${row.debtRatio}%는 100~200% → 레버리지 주의` };
      } else {
        evalData.scores.debt = -2;
        evalData.evals.debt = { status: 'negative', text: '위험', reason: `부채비율 ${row.debtRatio}% > 200% → 재무 리스크 높음` };
      }
      evalData.scores.total += evalData.scores.debt;
    } else {
      evalData.evals.debt = { status: 'none', text: '-', reason: '데이터 미제공' };
    }

    // 배당
    if (row.dividendYield !== null && row.dividendYield !== undefined) {
      if (row.dividendYield >= 4) evalData.scores.div = 1;
      else if (row.dividendYield >= 2) evalData.scores.div = 0.5;
      else evalData.scores.div = 0;
      evalData.scores.total += evalData.scores.div;
    }

    // 52주 위치
    if (row.price && row.high52w && row.low52w) {
      const pos = (row.price - row.low52w) / (row.high52w - row.low52w);
      if (pos <= 0.1) evalData.scores.total += 1;
      else if (pos > 0.9) evalData.scores.total -= 0.5;
    }

    // Grade
    const t = evalData.scores.total;
    if (t >= 8) { evalData.grade = 'A'; evalData.gradeColor = 'positive'; }
    else if (t >= 5) { evalData.grade = 'B+'; evalData.gradeColor = 'positive'; }
    else if (t >= 2) { evalData.grade = 'B'; evalData.gradeColor = 'neutral'; }
    else if (t >= -1) { evalData.grade = 'C'; evalData.gradeColor = 'warning'; }
    else { evalData.grade = 'D'; evalData.gradeColor = 'negative'; }

    // Bull / Bear
    const bb = this.extractBullBear(row);
    evalData.bulls = bb.bulls;
    evalData.bears = bb.bears;

    return evalData;
  }

  static extractBullBear(row) {
    const bulls = [];
    const bears = [];

    // Bulls
    if (row.roe >= 15) bulls.push(`✅ ROE ${row.roe}%로 우수한 자본 효율성 → 자기자본 대비 높은 이익 창출력`);
    if (row.per > 0 && row.per < 10) bulls.push(`✅ PER ${row.per}배로 시장 대비 저평가 → 이익 대비 주가 매력적`);
    if (row.pbr !== null && row.pbr < 1) bulls.push(`✅ PBR ${row.pbr}배로 순자산 가치 대비 저평가 → 안전마진 확보`);
    if (row.dividendYield >= 4) bulls.push(`✅ 배당수익률 ${row.dividendYield}%로 높은 현금 흐름 → 하방 경직성 확보`);
    if (row.debtRatio !== null && row.debtRatio < 50) bulls.push(`✅ 부채비율 ${row.debtRatio}%로 매우 안정적인 재무 구조`);
    if (row.price && row.high52w && row.price > row.high52w * 0.9) bulls.push(`✅ 52주 신고가 부근 → 강한 상승 모멘텀 유지 중`);
    if (row.price && row.high52w && row.price < row.high52w * 0.7 && row.roe > 10) bulls.push(`✅ 고점 대비 30%+ 조정, 펀더멘털 양호 → 매수 기회 탐색 가능`);

    // Bears
    if (row.per !== null && row.per < 0) bears.push(`⚠️ 당기순이익 적자 → PER 산출 불가, 수익성 확보가 급선무`);
    if (row.debtRatio > 200) bears.push(`⚠️ 부채비율 ${row.debtRatio}%로 높은 재무 리스크 → 금리 인상기 취약`);
    if (row.per > 30 && row.roe < 10) bears.push(`⚠️ PER ${row.per}배 고평가이나 ROE ${row.roe}% 저조 → 밸류에이션 부담`);
    if (row.roe !== null && row.roe >= 0 && row.roe < 5) bears.push(`⚠️ ROE ${row.roe}%로 낮은 수익성 → 이익 창출 능력 개선 필요`);
    if (row.price && row.high52w && row.price < row.high52w * 0.5) bears.push(`⚠️ 52주 고점 대비 반토막(-50%) → 강한 하락 추세 또는 펀더멘털 훼손`);
    if (row.pbr > 5) bears.push(`⚠️ PBR ${row.pbr}배로 순자산 대비 과도한 프리미엄 → 기대 성장 미달 시 급락 리스크`);

    if (bulls.length === 0) bulls.push("현재 데이터 기준 뚜렷한 긍정 요인이 감지되지 않았습니다.");
    if (bears.length === 0) bears.push("현재 데이터 기준 뚜렷한 리스크 요인이 감지되지 않았습니다.");

    return { 
      bulls: bulls.slice(0, 3), 
      bears: bears.slice(0, 3) 
    };
  }

  static detectAlerts(dataset) {
    const alerts = [];
    dataset.forEach(row => {
      if (row.per !== null && row.per < 0) {
        alerts.push({ level: 'critical', msg: `[적자 경보] ${row.name || '종목'}은 당기순이익 적자 상태입니다.` });
      }
      if (row.debtRatio > 300) {
        alerts.push({ level: 'critical', msg: `[재무 위험] ${row.name || '종목'}의 부채비율이 ${row.debtRatio}%로 매우 높습니다.` });
      }
      if (row.per > 50) {
        alerts.push({ level: 'warning', msg: `[고평가 주의] ${row.name || '종목'}의 PER이 ${row.per}배로 극단적 고평가입니다.` });
      }
      if (row.price && row.low52w && (row.price - row.low52w) / row.low52w < 0.05) {
        alerts.push({ level: 'warning', msg: `[저점 근접] ${row.name || '종목'}이 52주 최저가 부근입니다.` });
      }
      if (row.dividendYield >= 5) {
        alerts.push({ level: 'info', msg: `[고배당 감지] ${row.name || '종목'}의 배당수익률이 ${row.dividendYield}%입니다.` });
      }
    });

    // Deduplicate or limit
    return alerts.slice(0, 5); 
  }

  static generateOverallSummary(dataset, type) {
    if (type !== 'stock') {
      return "📊 현재 데이터 분석이 완료되었습니다. 각 탭에서 상세 내역을 확인하세요.";
    }

    const evaluated = dataset.map(d => this.evaluateStock(d));
    const gradeCounts = { A:0, 'B+':0, B:0, C:0, D:0 };
    let totalPer = 0, perCount = 0;
    
    evaluated.forEach(d => {
      if(gradeCounts[d.grade] !== undefined) gradeCounts[d.grade]++;
      if(d.per !== null && d.per > 0) { totalPer += d.per; perCount++; }
    });

    const avgPer = perCount > 0 ? (totalPer / perCount).toFixed(1) : '-';
    
    return `📊 총 ${dataset.length}개 종목 분석: A등급 ${gradeCounts['A']}개, B+등급 ${gradeCounts['B+']}개, B등급 ${gradeCounts['B']}개, C등급 ${gradeCounts['C']}개, D등급 ${gradeCounts['D']}개 | 평균 PER ${avgPer}배`;
  }
}

window.InsightEngine = InsightEngine;
