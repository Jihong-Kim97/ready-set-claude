/**
 * Ready Set Claude — Dashboard Frontend
 * Vanilla JS SPA
 */
const API = '';

// ─── Tab Navigation ───
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(`tab-${tab.dataset.tab}`).classList.add('active');

    if (tab.dataset.tab === 'catalog') loadCatalog();
    if (tab.dataset.tab === 'versions') loadVersions();
  });
});

// ─── Dashboard ───
async function loadDashboard() {
  try {
    const [healthRes, statusRes] = await Promise.all([
      fetch(`${API}/api/health`),
      fetch(`${API}/api/status`),
    ]);
    const health = await healthRes.json();
    const status = await statusRes.json();

    renderGauge(health.score);
    renderStatus(health, status);
    renderMcpBadges(status.mcpServers);
    renderSuggestions(health);
  } catch (err) {
    console.error('Dashboard load error:', err);
  }
}

function renderGauge(score) {
  const fill = document.getElementById('gauge-fill');
  const text = document.getElementById('gauge-score');
  const circumference = 314;
  const offset = circumference - (score / 100) * circumference;
  
  fill.style.strokeDashoffset = offset;
  text.textContent = score;

  if (score >= 80) fill.style.stroke = '#22c55e';
  else if (score >= 50) fill.style.stroke = '#eab308';
  else fill.style.stroke = '#ef4444';
}

function renderStatus(health, status) {
  const grid = document.getElementById('status-grid');
  const items = [
    ...health.ok.map(i => ({ ...i, status: 'ok' })),
    ...health.warn.map(i => ({ ...i, status: 'warn' })),
    ...health.error.map(i => ({ ...i, status: 'error' })),
  ];

  grid.innerHTML = items.map(item => {
    const icon = item.status === 'ok' ? '✅' : item.status === 'warn' ? '⚠️' : '❌';
    return `<div class="status-item ${item.status}">
      <span class="icon">${icon}</span>
      <span class="label">${item.messageKo}</span>
    </div>`;
  }).join('');
}

function renderMcpBadges(servers) {
  const container = document.getElementById('mcp-badges');
  if (!servers || servers.length === 0) {
    container.innerHTML = '<span class="badge-empty">설치된 MCP 서버 없음</span>';
    return;
  }
  container.innerHTML = servers.map(s => `<span class="badge">${s}</span>`).join('');
}

function renderSuggestions(health) {
  const list = document.getElementById('suggestions-list');
  const items = [...health.warn, ...health.error];

  if (items.length === 0) {
    list.innerHTML = '<div class="status-loading">✅ 모든 설정이 최적화되어 있습니다!</div>';
    return;
  }

  list.innerHTML = items.map(item => {
    const severity = item.result === 'error' ? '🔴' : '🟡';
    const hasfix = item.feature.fix ? `<button class="btn btn-outline" onclick="applyFix('${item.feature.id}')">적용</button>` : '';
    return `<div class="suggestion-item">
      <div style="display:flex;align-items:center">
        <span class="severity">${severity}</span>
        <span class="text">${item.messageKo}</span>
      </div>
      ${hasfix}
    </div>`;
  }).join('');
}

// ─── Catalog ───
let catalogData = [];

async function loadCatalog(filter = 'all', query = '') {
  try {
    const res = await fetch(`${API}/api/catalog`);
    catalogData = await res.json();
    renderCatalog(filter, query);
  } catch (err) {
    console.error('Catalog load error:', err);
  }
}

function renderCatalog(filter = 'all', query = '') {
  const grid = document.getElementById('catalog-grid');
  let items = catalogData;

  if (filter !== 'all') items = items.filter(i => i.type === filter);
  if (query) {
    const q = query.toLowerCase();
    items = items.filter(i =>
      i.name.toLowerCase().includes(q) ||
      i.descriptionKo.includes(q) ||
      i.category.includes(q)
    );
  }

  grid.innerHTML = items.map(item => {
    const typeClass = `type-${item.type}`;
    const stars = item.stars ? `<span class="catalog-card-stars">⭐ ${item.stars}</span>` : '<span></span>';
    const installed = item.installed;
    
    let actionBtn = '';
    if (item.type === 'mcp') {
      actionBtn = installed
        ? `<button class="btn btn-danger" onclick="uninstallItem('${item.id}')">제거</button>`
        : `<button class="btn btn-primary" onclick="installItem('${item.id}')">설치</button>`;
    } else {
      actionBtn = `<a href="${item.url}" target="_blank" class="btn btn-outline">GitHub ↗</a>`;
    }

    return `<div class="catalog-card">
      <div class="catalog-card-header">
        <span class="catalog-card-name">${item.name}</span>
        <span class="catalog-card-type ${typeClass}">${item.type}</span>
      </div>
      <div class="catalog-card-desc">${item.descriptionKo}</div>
      <div class="catalog-card-footer">
        ${stars}
        <div class="catalog-card-actions">${actionBtn}</div>
      </div>
    </div>`;
  }).join('');
}

// Catalog filter buttons
document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    renderCatalog(btn.dataset.filter, document.getElementById('catalog-search').value);
  });
});

// Catalog search
document.getElementById('catalog-search').addEventListener('input', (e) => {
  const active = document.querySelector('.filter-btn.active');
  renderCatalog(active?.dataset.filter || 'all', e.target.value);
});

// Install/Uninstall
async function installItem(id) {
  await fetch(`${API}/api/catalog/install/${id}`, { method: 'POST' });
  loadCatalog(document.querySelector('.filter-btn.active')?.dataset.filter || 'all');
  loadDashboard();
}

async function uninstallItem(id) {
  await fetch(`${API}/api/catalog/uninstall/${id}`, { method: 'POST' });
  loadCatalog(document.querySelector('.filter-btn.active')?.dataset.filter || 'all');
  loadDashboard();
}

// ─── Versions ───
async function loadVersions() {
  try {
    const res = await fetch(`${API}/api/versions`);
    const versions = await res.json();
    renderVersions(versions);
  } catch (err) {
    console.error('Versions load error:', err);
  }
}

function renderVersions(versions) {
  const list = document.getElementById('versions-list');

  if (versions.length === 0) {
    list.innerHTML = '<div class="status-loading">저장된 버전이 없습니다. 스냅샷을 저장하세요.</div>';
    return;
  }

  list.innerHTML = versions.reverse().map(v => {
    const date = new Date(v.created).toLocaleString('ko-KR');
    const autoTag = v.auto ? '<span class="version-auto">자동</span>' : '';
    return `<div class="version-card">
      <div class="version-info">
        <div style="display:flex;gap:8px;align-items:center">
          <span class="version-id">${v.id}</span>
          ${autoTag}
        </div>
        <span class="version-name">${v.name}</span>
        <span class="version-meta">${date} · 파일 ${v.files.length}개</span>
      </div>
      <div class="version-actions">
        <button class="btn btn-outline" onclick="restoreVersion('${v.id}')">복원</button>
      </div>
    </div>`;
  }).join('');
}

// Save version
document.getElementById('save-version-btn').addEventListener('click', async () => {
  const name = prompt('스냅샷 이름을 입력하세요:');
  if (!name) return;
  await fetch(`${API}/api/versions/save`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  });
  loadVersions();
});

// Restore version
async function restoreVersion(id) {
  if (!confirm(`버전 ${id}로 복원하시겠습니까?\n현재 설정은 자동 백업됩니다.`)) return;
  await fetch(`${API}/api/versions/restore/${id}`, { method: 'POST' });
  loadVersions();
  loadDashboard();
}

// ─── Init ───
loadDashboard();
