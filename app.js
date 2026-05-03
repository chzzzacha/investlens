// app.js

document.addEventListener('DOMContentLoaded', () => {
  const input     = document.getElementById('main-symbol');
  const btnSearch = document.getElementById('btn-search');
  const statusEl  = document.getElementById('search-status');
  const resultEl  = document.getElementById('stock-view-container');

  // 검색 실행
  btnSearch.addEventListener('click', () => {
    const q = input.value.trim();
    if (!q) { showStatus('종목명 또는 티커를 입력해주세요.', 'error'); return; }
    fetchStock(q);
  });

  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') btnSearch.click();
  });

  // 빠른 선택 프리셋
  document.querySelectorAll('.btn-preset').forEach(btn => {
    btn.addEventListener('click', () => {
      input.value = btn.dataset.q;
      fetchStock(btn.dataset.q);
    });
  });

  // 데이터 fetch + 렌더
  async function fetchStock(query) {
    resultEl.innerHTML = '';
    showStatus(`⏳ "${query}" 분석 중…`, 'loading');
    btnSearch.disabled = true;
    btnSearch.textContent = '분석 중…';

    try {
      const res  = await fetch(`/api/detail?q=${encodeURIComponent(query)}`);
      const json = await res.json();
      if (!json.success) throw new Error(json.error);

      hideStatus();
      StockView.render('stock-view-container', json.data);
      resultEl.scrollIntoView({ behavior: 'smooth', block: 'start' });

    } catch (err) {
      showStatus(`❌ ${err.message}`, 'error');
    } finally {
      btnSearch.disabled = false;
      btnSearch.textContent = '🔍 분석하기';
    }
  }

  function showStatus(msg, type) {
    statusEl.style.display = 'block';
    statusEl.className = `sv-status ${type}`;
    statusEl.innerHTML = msg;
  }

  function hideStatus() {
    statusEl.style.display = 'none';
  }

  document.getElementById('footer-date').textContent =
    `데이터 출처: Yahoo Finance · ${new Date().toLocaleDateString('ko-KR')}`;
});
