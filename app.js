// app.js

document.addEventListener('DOMContentLoaded', () => {
  // --- DOM Elements ---
  const btnUpload = document.getElementById('btn-upload');
  const btnDemo = document.getElementById('btn-demo');
  const btnTemplate = document.getElementById('btn-template');
  const fileInput = document.getElementById('file-input');
  const uploadArea = document.getElementById('upload-area');
  const fileSelectLink = document.getElementById('file-select-link');
  const demoNotice = document.getElementById('demo-notice');
  const alertBanner = document.getElementById('alert-banner');
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabPanes = document.querySelectorAll('.tab-pane');
  const stockSelector = document.getElementById('stock-selector');
  const searchInput = document.getElementById('table-search');

  let currentData = [];
  let currentDataType = 'stock';

  // --- Initial Load (demo_data.json 또는 내장 데모) ---
  async function initDashboard() {
    const demoData = await window.loadDemoData();
    loadData(demoData, 'stock', true);
    document.getElementById('footer-date').innerText = `데이터 기준일: ${new Date().toLocaleDateString()}`;
  }
  initDashboard();

  // --- Event Listeners ---
  
  // Tabs
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      tabBtns.forEach(b => b.classList.remove('active'));
      tabPanes.forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(btn.dataset.tab).classList.add('active');
      
      // Resize Plotly charts when tab becomes visible
      if(btn.dataset.tab === 'tab-summary' || btn.dataset.tab === 'tab-detail') {
        window.dispatchEvent(new Event('resize')); 
      }
    });
  });

  // Buttons
  btnUpload.addEventListener('click', () => {
    uploadArea.style.display = uploadArea.style.display === 'none' ? 'block' : 'none';
  });

  btnDemo.addEventListener('click', async () => {
    const demoData = await window.loadDemoData();
    loadData(demoData, 'stock', true);
  });

  btnTemplate.addEventListener('click', downloadTemplate);

  // --- Live Data (Vercel Serverless API) ---
  const btnLive = document.getElementById('btn-live');
  const livePanel = document.getElementById('live-search-panel');
  const liveSymbolsInput = document.getElementById('live-symbols');
  const btnLiveFetch = document.getElementById('btn-live-fetch');
  const liveStatus = document.getElementById('live-status');
  const presetBtns = document.querySelectorAll('.preset-buttons .btn-sm');

  btnLive.addEventListener('click', () => {
    livePanel.style.display = livePanel.style.display === 'none' ? 'block' : 'none';
    uploadArea.style.display = 'none'; // 업로드 패널 닫기
  });

  presetBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      liveSymbolsInput.value = btn.dataset.symbols;
      fetchLiveData(btn.dataset.symbols);
    });
  });

  btnLiveFetch.addEventListener('click', () => {
    const symbols = liveSymbolsInput.value.trim();
    if (!symbols) {
      setLiveStatus('종목 심볼을 입력해주세요.', 'error');
      return;
    }
    fetchLiveData(symbols);
  });

  liveSymbolsInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      btnLiveFetch.click();
    }
  });

  // --- 종목 분석 탭 (📈) ---
  const btnAnalyze = document.getElementById('btn-analyze');
  const analyzeInput = document.getElementById('analyze-symbol');
  const analyzeStatus = document.getElementById('analyze-status');

  btnAnalyze.addEventListener('click', () => {
    const sym = analyzeInput.value.trim();
    if (!sym) { showAnalyzeStatus('종목 심볼을 입력해주세요. 예: AAPL, 005930.KS', 'error'); return; }
    fetchAndRenderStock(sym);
  });

  analyzeInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') btnAnalyze.click();
  });

  document.querySelectorAll('.sv-preset').forEach(btn => {
    btn.addEventListener('click', () => {
      const sym = btn.dataset.symbol;
      analyzeInput.value = sym;
      fetchAndRenderStock(sym);
    });
  });

  async function fetchAndRenderStock(symbol) {
    const container = document.getElementById('stock-view-container');
    container.innerHTML = '';
    showAnalyzeStatus(`⏳ ${symbol} 데이터를 Yahoo Finance에서 불러오는 중...`, 'loading');

    try {
      const res = await fetch(`/api/detail?symbol=${encodeURIComponent(symbol.toUpperCase())}`);
      const json = await res.json();

      if (!json.success || !json.data) {
        throw new Error(json.error || '데이터를 가져오지 못했습니다.');
      }

      hideAnalyzeStatus();
      StockView.render('stock-view-container', json.data);

    } catch (err) {
      showAnalyzeStatus(`❌ ${err.message}`, 'error');
    }
  }

  function showAnalyzeStatus(msg, type) {
    analyzeStatus.style.display = 'block';
    analyzeStatus.className = `sv-status ${type}`;
    analyzeStatus.innerHTML = msg;
  }

  function hideAnalyzeStatus() {
    analyzeStatus.style.display = 'none';
  }

  async function fetchLiveData(symbols) {
    setLiveStatus('⏳ Yahoo Finance에서 실시간 데이터를 불러오는 중...', 'loading');
    
    try {
      // 로컬 개발일 때는 http://localhost:3000/api/search 가 호출됨 (Vercel CLI 사용시)
      // 배포되면 실제 도메인의 /api/search 가 호출됨
      const response = await fetch(`/api/search?symbols=${encodeURIComponent(symbols)}`);
      
      if (!response.ok) {
        const errBody = await response.json().catch(() => ({}));
        throw new Error(errBody.error || `서버 응답 에러 (${response.status})`);
      }

      const result = await response.json();
      
      if (!result.success || !result.data || result.data.length === 0) {
        throw new Error(result.error || '유효한 데이터를 가져오지 못했습니다.');
      }

      setLiveStatus(`✅ ${result.count}개 종목 데이터를 성공적으로 불러왔습니다. (${new Date(result.timestamp).toLocaleString()})`, 'success');
      
      // 데모 안내 숨기고 실시간 데이터로 갱신
      livePanel.style.display = 'none';
      document.getElementById('demo-notice').style.display = 'none';
      loadData(result.data, 'stock', false);

    } catch (err) {
      console.error('Live data fetch error:', err);
      setLiveStatus(`❌ ${err.message}`, 'error');
    }
  }

  function setLiveStatus(msg, type) {
    liveStatus.style.display = 'block';
    liveStatus.className = `live-status ${type}`;
    liveStatus.innerText = msg;
  }


  // File Upload Logic
  fileSelectLink.addEventListener('click', (e) => {
    e.preventDefault();
    fileInput.click();
  });

  fileInput.addEventListener('change', handleFileUpload);
  
  uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('dragover');
  });
  uploadArea.addEventListener('dragleave', () => {
    uploadArea.classList.remove('dragover');
  });
  uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('dragover');
    if (e.dataTransfer.files.length) {
      fileInput.files = e.dataTransfer.files;
      handleFileUpload();
    }
  });

  // Stock Selector
  stockSelector.addEventListener('change', (e) => {
    const selected = currentData.find(d => d.name === e.target.value);
    if (selected) {
      updateDetailTab(selected);
      updateSummaryCardsForSingle(selected);
    } else {
      updateSummaryCards(currentData); // Revert to average
    }
  });

  // Table Search
  searchInput.addEventListener('input', (e) => {
    const q = e.target.value.toLowerCase();
    const filtered = currentData.filter(d => (d.name || '').toLowerCase().includes(q));
    renderTable(filtered);
  });

  // --- Core Functions ---

  function handleFileUpload() {
    if (!fileInput.files.length) return;
    const file = fileInput.files[0];
    
    document.getElementById('upload-spinner').style.display = 'block';

    DataParser.parseFile(file, (result) => {
      document.getElementById('upload-spinner').style.display = 'none';
      uploadArea.style.display = 'none';
      demoNotice.style.display = 'none';
      loadData(result.data, result.type, false);
      alert('데이터가 성공적으로 분석되었습니다.');
    }, (errorMsg) => {
      document.getElementById('upload-spinner').style.display = 'none';
      alert(errorMsg);
    });
  }

  function downloadTemplate() {
    const content = DataParser.getTemplateCSVContent();
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'InvestLens_Template.csv';
    link.click();
  }

  function loadData(data, type, isDemo) {
    currentData = data;
    currentDataType = type;
    
    demoNotice.style.display = isDemo ? 'block' : 'none';

    // Alerts
    const alerts = InsightEngine.detectAlerts(data);
    renderAlerts(alerts);

    // Summary Opinion
    const opinionText = InsightEngine.generateOverallSummary(data, type);
    document.getElementById('opinion-text').innerText = opinionText;
    document.getElementById('opinion-badge').innerText = isDemo ? 'A-' : 'M'; // Mock multi

    // Render Components
    updateSummaryCards(data);
    ChartEngine.renderSummaryCharts('chart-grid', data, type);
    
    // Setup Selector & Detail Tab
    setupStockSelector(data);
    if(data.length > 0) {
      stockSelector.value = data[0].name || '';
      updateDetailTab(data[0]);
    }

    // Table
    renderTable(data);
  }

  function renderAlerts(alerts) {
    alertBanner.innerHTML = '';
    if (alerts.length === 0) {
      alertBanner.style.display = 'none';
      return;
    }
    alertBanner.style.display = 'flex';
    alerts.forEach(a => {
      const badge = document.createElement('div');
      badge.className = `alert-badge ${a.level}`;
      badge.innerText = a.msg;
      if(a.level === 'critical') badge.classList.add('pulse');
      alertBanner.appendChild(badge);
    });
  }

  function updateSummaryCards(data) {
    const container = document.getElementById('summary-cards');
    container.innerHTML = '';
    if(data.length === 0) return;

    // Calculate Averages for display
    let avgPer = 0, avgPbr = 0, avgRoe = 0;
    let countPer = 0, countPbr = 0, countRoe = 0;

    data.forEach(d => {
      if(d.per) { avgPer += d.per; countPer++; }
      if(d.pbr) { avgPbr += d.pbr; countPbr++; }
      if(d.roe) { avgRoe += d.roe; countRoe++; }
    });

    const perStr = countPer > 0 ? (avgPer/countPer).toFixed(1) : '-';
    const roeStr = countRoe > 0 ? (avgRoe/countRoe).toFixed(1) : '-';
    
    const cardsHtml = `
      <div class="summary-card glass-card">
        <div class="card-label">데이터 수 <span class="info-icon" title="분석된 종목 수">ℹ️</span></div>
        <div class="card-value">${data.length}건</div>
      </div>
      <div class="summary-card glass-card">
        <div class="card-label">평균 PER <span class="info-icon" title="평균 주가수익비율">ℹ️</span></div>
        <div class="card-value">${perStr}배</div>
      </div>
      <div class="summary-card glass-card">
        <div class="card-label">평균 ROE <span class="info-icon" title="평균 자기자본이익률">ℹ️</span></div>
        <div class="card-value">${roeStr}%</div>
      </div>
    `;
    container.innerHTML = cardsHtml;
  }

  function updateSummaryCardsForSingle(stock) {
    const evalData = InsightEngine.evaluateStock(stock);
    const container = document.getElementById('summary-cards');
    
    container.innerHTML = `
      <div class="summary-card glass-card">
        <div class="card-label">종목명</div>
        <div class="card-value">${stock.name}</div>
      </div>
      <div class="summary-card glass-card">
        <div class="card-label">PER <span class="info-icon" title="${evalData.evals.per?.reason || ''}">ℹ️</span></div>
        <div class="card-value" style="color: var(--color-${evalData.evals.per?.status || 'text-main'})">${stock.per || '-'}배</div>
        <div class="card-status">${evalData.evals.per?.text || ''}</div>
      </div>
      <div class="summary-card glass-card">
        <div class="card-label">ROE <span class="info-icon" title="${evalData.evals.roe?.reason || ''}">ℹ️</span></div>
        <div class="card-value" style="color: var(--color-${evalData.evals.roe?.status || 'text-main'})">${stock.roe || '-'}%</div>
        <div class="card-status">${evalData.evals.roe?.text || ''}</div>
      </div>
      <div class="summary-card glass-card">
        <div class="card-label">부채비율 <span class="info-icon" title="${evalData.evals.debt?.reason || ''}">ℹ️</span></div>
        <div class="card-value" style="color: var(--color-${evalData.evals.debt?.status || 'text-main'})">${stock.debtRatio || '-'}%</div>
        <div class="card-status">${evalData.evals.debt?.text || ''}</div>
      </div>
    `;
  }

  function setupStockSelector(data) {
    stockSelector.innerHTML = '<option value="">종목 선택 (평균 보기)</option>';
    data.forEach(d => {
      if(d.name) {
        const opt = document.createElement('option');
        opt.value = d.name;
        opt.innerText = d.name;
        stockSelector.appendChild(opt);
      }
    });
  }

  function updateDetailTab(stock) {
    const evalData = InsightEngine.evaluateStock(stock);
    
    // Grade Reason
    const gradeReasons = document.getElementById('grade-reasons');
    gradeReasons.innerHTML = `
      <li><strong>종합 등급: ${evalData.grade}</strong> (합산 점수: ${evalData.scores.total}점)</li>
      <li>PER 평가: ${evalData.evals.per?.reason} (${evalData.scores.per}점)</li>
      <li>ROE 평가: ${evalData.evals.roe?.reason} (${evalData.scores.roe}점)</li>
      <li>PBR 평가: ${evalData.evals.pbr?.reason} (${evalData.scores.pbr}점)</li>
      <li>부채 평가: ${evalData.evals.debt?.reason} (${evalData.scores.debt}점)</li>
    `;

    // Bulls & Bears
    const renderList = (id, items) => {
      const ul = document.getElementById(id);
      ul.innerHTML = '';
      items.forEach(item => {
        const li = document.createElement('li');
        li.innerText = item;
        ul.appendChild(li);
      });
    };
    renderList('bull-points', evalData.bulls);
    renderList('bear-points', evalData.bears);

    // Radar Chart
    ChartEngine.renderRadarChart('chart-radar', stock);
  }

  function renderTable(data) {
    if(data.length === 0) return;
    
    const thead = document.getElementById('table-header');
    const tbody = document.getElementById('table-body');
    
    // Headers
    const keys = Object.keys(data[0]);
    thead.innerHTML = keys.map(k => `<th>${k}</th>`).join('');

    // Body
    tbody.innerHTML = data.map(row => {
      return `<tr>${keys.map(k => `<td>${row[k] !== null ? row[k] : '-'}</td>`).join('')}</tr>`;
    }).join('');
  }

});
