// chart-engine.js

const CHART_COLORS = [
  '#3742fa', '#7c5cfc', '#00d4aa', '#ffa502', '#ff6348', '#2ed573', '#1e90ff', '#ff4757'
];

const PLOTLY_LAYOUT_DEFAULTS = {
  paper_bgcolor: 'rgba(0,0,0,0)',
  plot_bgcolor: 'rgba(0,0,0,0)',
  font: { family: 'Inter, Noto Sans KR, sans-serif', color: '#dfe6e9', size: 12 },
  margin: { t: 40, r: 20, b: 40, l: 50 },
  showlegend: true,
  legend: { bgcolor: 'rgba(0,0,0,0)', font: { color: '#8395a7', size: 11 } },
  xaxis: { gridcolor: 'rgba(255,255,255,0.05)', zerolinecolor: 'rgba(255,255,255,0.1)', tickfont: { color: '#8395a7' } },
  yaxis: { gridcolor: 'rgba(255,255,255,0.05)', zerolinecolor: 'rgba(255,255,255,0.1)', tickfont: { color: '#8395a7' } }
};

const PLOTLY_CONFIG = { responsive: true, displayModeBar: false };

class ChartEngine {
  
  static renderSummaryCharts(containerId, dataset, type) {
    const container = document.getElementById(containerId);
    container.innerHTML = ''; // Clear existing

    if (type === 'stock') {
      this.createBarChart(container, 'chart-financials', '종목별 수익성(ROE) 비교', dataset, 'name', 'roe', 'ROE (%)', CHART_COLORS[0]);
      this.createBarChart(container, 'chart-valuation', '종목별 밸류에이션(PER) 비교', dataset, 'name', 'per', 'PER (배)', CHART_COLORS[1]);
      this.createScatterChart(container, 'chart-scatter', 'PER vs ROE', dataset);
    } else if (type === 'etf') {
      this.createBarChart(container, 'chart-return-1y', '1년 수익률 비교', dataset, 'name', 'return1y', '수익률 (%)', CHART_COLORS[2]);
      this.createBarChart(container, 'chart-expense', '총보수 비교', dataset, 'name', 'expenseRatio', '보수율 (%)', CHART_COLORS[3]);
    } else if (type === 'portfolio') {
      this.createPieChart(container, 'chart-weight', '포트폴리오 비중', dataset, 'name', 'weight');
      this.createBarChart(container, 'chart-port-return', '종목별 매수 대비 수익률', dataset, 'name', 'price', '현재가', CHART_COLORS[4]); // Simplification
    } else {
      // General
      const numKeys = Object.keys(dataset[0]).filter(k => typeof dataset[0][k] === 'number');
      if(numKeys.length > 0) {
        this.createBarChart(container, 'chart-gen-1', `${numKeys[0]} 비교`, dataset, 'name', numKeys[0], numKeys[0], CHART_COLORS[0]);
      }
    }
  }

  static createChartWrapper(container, id, title) {
    const wrapper = document.createElement('div');
    wrapper.className = 'chart-wrapper glass-card';
    wrapper.innerHTML = `<div class="chart-title">${title}</div><div id="${id}" class="plot-container"></div>`;
    container.appendChild(wrapper);
    return id;
  }

  static createBarChart(container, id, title, data, xKey, yKey, yLabel, color) {
    const targetId = this.createChartWrapper(container, id, title);
    
    const validData = data.filter(d => d[yKey] !== null && d[yKey] !== undefined);
    
    const trace = {
      x: validData.map(d => d[xKey] || 'Unknown'),
      y: validData.map(d => d[yKey]),
      type: 'bar',
      marker: { color: color },
      name: yLabel
    };

    const layout = {
      ...PLOTLY_LAYOUT_DEFAULTS,
      yaxis: { ...PLOTLY_LAYOUT_DEFAULTS.yaxis, title: yLabel }
    };

    Plotly.newPlot(targetId, [trace], layout, PLOTLY_CONFIG);
  }

  static createScatterChart(container, id, title, data) {
    const targetId = this.createChartWrapper(container, id, title);
    
    const validData = data.filter(d => d.per !== null && d.roe !== null);
    
    const trace = {
      x: validData.map(d => d.per),
      y: validData.map(d => d.roe),
      text: validData.map(d => d.name),
      mode: 'markers+text',
      type: 'scatter',
      textposition: 'top center',
      marker: { size: 12, color: CHART_COLORS[2] }
    };

    const layout = {
      ...PLOTLY_LAYOUT_DEFAULTS,
      xaxis: { ...PLOTLY_LAYOUT_DEFAULTS.xaxis, title: 'PER (배)' },
      yaxis: { ...PLOTLY_LAYOUT_DEFAULTS.yaxis, title: 'ROE (%)' }
    };

    Plotly.newPlot(targetId, [trace], layout, PLOTLY_CONFIG);
  }

  static createPieChart(container, id, title, data, labelKey, valueKey) {
    const targetId = this.createChartWrapper(container, id, title);
    const validData = data.filter(d => d[valueKey] !== null);

    const trace = {
      labels: validData.map(d => d[labelKey] || 'Unknown'),
      values: validData.map(d => d[valueKey]),
      type: 'pie',
      hole: 0.4,
      marker: { colors: CHART_COLORS }
    };

    const layout = {
      ...PLOTLY_LAYOUT_DEFAULTS,
      margin: { t: 20, b: 20, l: 20, r: 20 }
    };

    Plotly.newPlot(targetId, [trace], layout, PLOTLY_CONFIG);
  }

  static renderRadarChart(containerId, stock) {
    const container = document.getElementById(containerId);
    if (!container) return;

    // 성장성 (ROE)
    const growth = stock.roe ? Math.min((stock.roe / 20) * 100, 100) : 0;
    // 수익성 (PER 낮을수록 좋음)
    const profit = stock.per && stock.per > 0 ? Math.max(0, (1 - stock.per/50) * 100) : 0;
    // 안정성 (부채비율 낮을수록 좋음)
    const safety = stock.debtRatio ? Math.max(0, (1 - stock.debtRatio/300) * 100) : 0;
    // 밸류에이션 (PBR 낮을수록 좋음)
    const value = stock.pbr ? Math.max(0, (1 - stock.pbr/5) * 100) : 0;
    // 배당
    const div = stock.dividendYield ? Math.min((stock.dividendYield / 6) * 100, 100) : 0;

    const data = [{
      type: 'scatterpolar',
      r: [growth, profit, safety, value, div, growth],
      theta: ['성장성(ROE)', '수익성(PER)', '안정성(부채)', '밸류(PBR)', '배당매력', '성장성(ROE)'],
      fill: 'toself',
      fillcolor: 'rgba(124, 92, 252, 0.4)',
      line: { color: '#7c5cfc' },
      name: stock.name
    }];

    const layout = {
      ...PLOTLY_LAYOUT_DEFAULTS,
      polar: {
        radialaxis: { visible: true, range: [0, 100], color: '#8395a7', gridcolor: 'rgba(255,255,255,0.1)' },
        angularaxis: { color: '#dfe6e9' },
        bgcolor: 'rgba(0,0,0,0)'
      },
      showlegend: false,
      margin: { t: 30, r: 30, b: 30, l: 30 }
    };

    Plotly.newPlot(containerId, data, layout, PLOTLY_CONFIG);
  }
}

window.ChartEngine = ChartEngine;
