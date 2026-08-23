// ============================================================
// EcoGuard Golden Corridor — Main Application Controller
// ============================================================

// ---- Chart instances (to destroy/recreate on filter change) ----
const Charts = {};

// ---- Navigation ----
function navigate(page) {
  document.querySelectorAll('.page-section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const section = document.getElementById('page-' + page);
  if (section) section.classList.add('active');
  const navItem = document.querySelector(`.nav-item[data-page="${page}"]`);
  if (navItem) navItem.classList.add('active');
  const titles = {
    home: 'Home', dashboard: 'Dashboard', monitoring: 'Live Monitoring',
    map: 'Pollution Map', history: 'Historical Analysis', alerts: 'Alerts',
    ecoai: 'EcoAI Assistant', about: 'About Project'
  };
  document.getElementById('topbarTitle').textContent = titles[page] || page;

  // Lazy-init pages on first visit
  if (page === 'map') initMap();
  if (page === 'history') initHistoryCharts();
  if (page === 'ecoai') initEcoAI();
  if (page === 'about') initAbout();

  // Close mobile sidebar
  document.getElementById('sidebar').classList.remove('open');

  window.scrollTo(0, 0);
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

// ---- Utility: format date ----
function fmtDate(isoStr) {
  const d = new Date(isoStr);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) +
    ' ' + d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

function fmtDateShort(isoStr) {
  const d = new Date(isoStr);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

// ---- Utility: risk color ----
function riskColor(risk) {
  return { SAFE: '#22c55e', MODERATE: '#f59e0b', HIGH: '#f97316', CRITICAL: '#ef4444' }[risk] || '#6b7280';
}

function riskBgColor(risk) {
  return { SAFE: 'rgba(34,197,94,.15)', MODERATE: 'rgba(245,158,11,.15)', HIGH: 'rgba(249,115,22,.15)', CRITICAL: 'rgba(239,68,68,.15)' }[risk] || 'rgba(107,114,128,.15)';
}

// ---- Chart defaults ----
Chart.defaults.color = '#8b95aa';
Chart.defaults.borderColor = '#2e3a52';
Chart.defaults.font.family = '-apple-system,"Segoe UI",system-ui,sans-serif';

// ============================================================
// HOME PAGE
// ============================================================
function initHome() {
  const readings = CURRENT_READINGS;
  const locs = DEMO_LOCATIONS;
  const activeAlerts = DEMO_ALERTS.filter(a => a.status === 'ACTIVE').length;
  const allRisks = Object.values(readings).map(r => r.risk);
  const highRisk = allRisks.filter(r => r === 'HIGH' || r === 'CRITICAL').length;
  const avgAqi = Math.round(Object.values(readings).reduce((s, r) => s + r.aqi, 0) / Object.values(readings).length);

  const statsEl = document.getElementById('homeStats');
  statsEl.innerHTML = [
    { icon: '📡', value: locs.length, label: 'Monitoring Locations' },
    { icon: '🌬️', value: avgAqi, label: 'Current Average AQI' },
    { icon: '🚨', value: activeAlerts, label: 'Active Alerts' },
    { icon: '⚠️', value: highRisk, label: 'High-Risk Zones' }
  ].map(s => `
    <div class="home-stat-card">
      <div class="home-stat-icon">${s.icon}</div>
      <div>
        <div class="home-stat-value">${s.value}</div>
        <div class="home-stat-label">${s.label}</div>
      </div>
    </div>
  `).join('');
}

// ============================================================
// DASHBOARD
// ============================================================
function initDashboard() {
  const readings = Object.entries(CURRENT_READINGS);

  // Last update
  document.getElementById('dashLastUpdate').textContent = fmtDate(Object.values(CURRENT_READINGS)[0].lastUpdated);

  // Overall stats
  const avgAqi  = Math.round(readings.reduce((s, [,r]) => s + r.aqi, 0)  / readings.length);
  const avgPm25 = Math.round(readings.reduce((s, [,r]) => s + r.pm25, 0) / readings.length);
  const avgPm10 = Math.round(readings.reduce((s, [,r]) => s + r.pm10, 0) / readings.length);
  const activeAlerts = DEMO_ALERTS.filter(a => a.status === 'ACTIVE').length;
  const highRisk = readings.filter(([,r]) => r.risk === 'HIGH' || r.risk === 'CRITICAL').length;
  const worstRisk = ['CRITICAL','HIGH','MODERATE','SAFE'].find(r => readings.some(([,rd]) => rd.risk === r));

  const statDefs = [
    { label: 'Overall AQI', value: avgAqi, unit: '', icon: '🌬️', color: avgAqi > 150 ? 'red' : avgAqi > 100 ? 'amber' : 'green', desc: 'Corridor average' },
    { label: 'PM2.5', value: avgPm25, unit: 'µg/m³', icon: '🔬', color: 'orange', desc: 'Fine particulate matter' },
    { label: 'PM10', value: avgPm10, unit: 'µg/m³', icon: '💨', color: 'blue', desc: 'Coarse particulate matter' },
    { label: 'Active Alerts', value: activeAlerts, unit: '', icon: '🚨', color: 'red', desc: 'Threshold breaches' },
    { label: 'High-Risk Zones', value: highRisk, unit: '', icon: '⚠️', color: 'amber', desc: 'High + Critical stations' },
    { label: 'Overall Risk', value: worstRisk, unit: '', icon: '🎯', color: worstRisk === 'CRITICAL' ? 'red' : worstRisk === 'HIGH' ? 'orange' : worstRisk === 'MODERATE' ? 'amber' : 'green', desc: 'Highest active risk level' }
  ];

  document.getElementById('dashStatRow').innerHTML = statDefs.map(s => `
    <div class="stat-card ${s.color}">
      <div class="stat-icon">${s.icon}</div>
      <div class="stat-label">${s.label}</div>
      <div><span class="stat-value">${s.value}</span><span class="stat-unit">${s.unit}</span></div>
      <div class="stat-desc">${s.desc}</div>
    </div>
  `).join('');

  // EcoAI Insight
  document.getElementById('dashInsight').textContent = EcoAI.generateDashboardInsight();

  // Risk distribution
  const riskCounts = { SAFE: 0, MODERATE: 0, HIGH: 0, CRITICAL: 0 };
  readings.forEach(([,r]) => riskCounts[r.risk]++);
  const colors = { SAFE: '#22c55e', MODERATE: '#f59e0b', HIGH: '#f97316', CRITICAL: '#ef4444' };
  document.getElementById('riskDistribution').innerHTML = Object.entries(riskCounts).map(([risk, count]) => `
    <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;">
      <span style="font-size:12px;width:80px;color:${colors[risk]};font-weight:600;">${risk}</span>
      <div class="gauge-bar" style="flex:1;height:10px;">
        <div class="gauge-fill" style="width:${(count/readings.length)*100}%;background:${colors[risk]};"></div>
      </div>
      <span style="font-size:13px;font-weight:700;color:${colors[risk]};width:20px;">${count}</span>
    </div>
  `).join('');

  // Location table
  const locNames = { vapi: 'Vapi Industrial', sarigam: 'Sarigam Industrial', panoli: 'Panoli Industrial', ankleshwar: 'Ankleshwar Industrial', bharuch: 'Bharuch Region' };
  document.getElementById('dashTable').innerHTML = `
    <thead><tr>
      <th>Location</th><th>AQI</th><th>PM2.5</th><th>PM10</th><th>SO₂</th><th>NO₂</th><th>Water QI</th><th>Risk</th><th>Updated</th>
    </tr></thead>
    <tbody>${readings.map(([id, r]) => `
      <tr>
        <td style="font-weight:600;">${locNames[id] || id}</td>
        <td style="color:${riskColor(RiskEngine.analyze(r).checks.aqi)};font-weight:600;">${r.aqi}</td>
        <td>${r.pm25} µg/m³</td>
        <td>${r.pm10} µg/m³</td>
        <td>${r.so2} µg/m³</td>
        <td>${r.no2} µg/m³</td>
        <td>${r.waterQualityIndex}</td>
        <td><span class="badge badge-${r.risk.toLowerCase()}">${r.risk}</span></td>
        <td style="color:var(--text-muted);font-size:12px;">${fmtDate(r.lastUpdated)}</td>
      </tr>`).join('')}
    </tbody>`;

  // AQI bar chart
  const locLabels = readings.map(([id]) => locNames[id] || id);
  const aqiValues = readings.map(([,r]) => r.aqi);
  if (Charts.dashAqi) Charts.dashAqi.destroy();
  Charts.dashAqi = new Chart(document.getElementById('dashAqiChart'), {
    type: 'bar',
    data: {
      labels: locLabels,
      datasets: [{ label: 'AQI', data: aqiValues,
        backgroundColor: readings.map(([,r]) => riskBgColor(r.risk)),
        borderColor:     readings.map(([,r]) => riskColor(r.risk)),
        borderWidth: 2, borderRadius: 5 }]
    },
    options: { responsive: true, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, grid: { color: '#2e3a52' } }, x: { grid: { display: false } } } }
  });

  // Air parameters radar
  if (Charts.dashAir) Charts.dashAir.destroy();
  Charts.dashAir = new Chart(document.getElementById('dashAirChart'), {
    type: 'bar',
    data: {
      labels: locLabels,
      datasets: [
        { label: 'PM2.5', data: readings.map(([,r])=>r.pm25), backgroundColor: 'rgba(249,115,22,.7)', borderRadius: 4 },
        { label: 'PM10',  data: readings.map(([,r])=>r.pm10), backgroundColor: 'rgba(59,130,246,.7)',  borderRadius: 4 },
        { label: 'SO₂',   data: readings.map(([,r])=>r.so2),  backgroundColor: 'rgba(245,158,11,.7)', borderRadius: 4 }
      ]
    },
    options: { responsive: true, plugins: { legend: { position: 'top' } }, scales: { y: { beginAtZero: true, grid: { color: '#2e3a52' } }, x: { grid: { display: false } } } }
  });

  // Water quality
  if (Charts.dashWater) Charts.dashWater.destroy();
  Charts.dashWater = new Chart(document.getElementById('dashWaterChart'), {
    type: 'doughnut',
    data: {
      labels: locLabels,
      datasets: [{ data: readings.map(([,r])=>r.waterQualityIndex),
        backgroundColor: readings.map(([,r]) => riskBgColor(r.risk)),
        borderColor:     readings.map(([,r]) => riskColor(r.risk)),
        borderWidth: 2 }]
    },
    options: { responsive: true, cutout: '55%', plugins: { legend: { position: 'bottom', labels: { font: { size: 11 } } } } }
  });
}

// ============================================================
// LIVE MONITORING
// ============================================================
function initMonitoring() {
  const grid = document.getElementById('monitoringGrid');
  const locNames = { vapi: 'Vapi Industrial Area', sarigam: 'Sarigam Industrial Area', panoli: 'Panoli Industrial Area', ankleshwar: 'Ankleshwar Industrial Area', bharuch: 'Bharuch Region' };

  grid.innerHTML = Object.entries(CURRENT_READINGS).map(([id, r]) => {
    const ra = RiskEngine.analyze(r);
    return `
    <div class="station-card risk-${ra.overallRisk.toLowerCase()}" onclick="showStationDetail('${id}', this)">
      <div class="station-header">
        <div class="station-name">${locNames[id] || id}</div>
        <span class="badge badge-${ra.overallRisk.toLowerCase()}">${ra.overallRisk}</span>
      </div>
      <div class="station-params">
        <div class="station-param">
          <span class="p-label">AQI</span>
          <span class="p-value" style="color:${riskColor(ra.checks.aqi)};">${r.aqi}</span>
        </div>
        <div class="station-param">
          <span class="p-label">PM2.5</span>
          <span class="p-value">${r.pm25}</span>
          <span class="p-unit">µg/m³</span>
        </div>
        <div class="station-param">
          <span class="p-label">SO₂</span>
          <span class="p-value">${r.so2}</span>
          <span class="p-unit">µg/m³</span>
        </div>
        <div class="station-param">
          <span class="p-label">PM10</span>
          <span class="p-value">${r.pm10}</span>
          <span class="p-unit">µg/m³</span>
        </div>
        <div class="station-param">
          <span class="p-label">Water QI</span>
          <span class="p-value" style="color:${riskColor(ra.checks.wqi)};">${r.waterQualityIndex}</span>
        </div>
        <div class="station-param">
          <span class="p-label">NO₂</span>
          <span class="p-value">${r.no2}</span>
          <span class="p-unit">µg/m³</span>
        </div>
      </div>
      <div class="station-footer">
        <span>Click for full details</span>
        <span>${fmtDate(r.lastUpdated)}</span>
      </div>
    </div>`;
  }).join('');
}

function showStationDetail(id, cardEl) {
  const r = CURRENT_READINGS[id];
  const loc = DEMO_LOCATIONS.find(l => l.id === id);
  const ra = RiskEngine.analyze(r);
  const recs = RiskEngine.getRecommendations(ra, r);

  document.querySelectorAll('.station-card').forEach(c => c.classList.remove('selected'));
  if (cardEl) cardEl.classList.add('selected');

  const panel = document.getElementById('detailPanel');
  panel.style.display = 'block';
  panel.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;">
      <div>
        <div style="font-size:18px;font-weight:700;">${loc ? loc.name : id}</div>
        <div style="font-size:12px;color:var(--text-muted);">${loc ? loc.district + ', ' + loc.state : ''}</div>
      </div>
      <span class="badge badge-${ra.overallRisk.toLowerCase()}" style="font-size:14px;padding:6px 16px;">${RiskEngine.getRiskEmoji(ra.overallRisk)} ${ra.overallRisk}</span>
    </div>

    <div class="detail-grid">
      <div>
        <div class="param-group-title">🌬️ Air Quality Parameters</div>
        ${renderParamRow('AQI', r.aqi, '', ra.checks.aqi, 300)}
        ${renderParamRow('PM2.5', r.pm25, 'µg/m³', ra.checks.pm25, 200)}
        ${renderParamRow('PM10', r.pm10, 'µg/m³', ra.checks.pm10, 300)}
        ${renderParamRow('SO₂', r.so2, 'µg/m³', ra.checks.so2, 150)}
        ${renderParamRow('NO₂', r.no2, 'µg/m³', ra.checks.no2, 150)}
        ${renderParamRow('CO', r.co, 'mg/m³', ra.checks.co, 15)}
      </div>
      <div>
        <div class="param-group-title">💧 Water Quality Parameters</div>
        ${renderParamRow('pH', r.ph, '', 'SAFE', 14, false)}
        ${renderParamRow('Turbidity', r.turbidity, 'NTU', r.turbidity > 25 ? 'HIGH' : r.turbidity > 15 ? 'MODERATE' : 'SAFE', 60)}
        ${renderParamRow('Dissolved O₂', r.dissolvedOxygen, 'mg/L', r.dissolvedOxygen < 4 ? 'CRITICAL' : r.dissolvedOxygen < 5 ? 'HIGH' : 'SAFE', 15, false)}
        ${renderParamRow('Water Temp', r.waterTemp, '°C', 'SAFE', 50, false)}
        ${renderParamRow('Water QI', r.waterQualityIndex, '', ra.checks.wqi, 100, false)}
      </div>
    </div>

    <div style="margin-top:16px;padding:14px;background:var(--surface2);border-radius:var(--radius-sm);border:1px solid var(--border);">
      <div style="font-size:12px;font-weight:700;color:var(--text-muted);margin-bottom:8px;">⚡ RISK EXPLANATION</div>
      <div style="font-size:13px;">${ra.explanation}</div>
    </div>

    <div style="margin-top:14px;">
      <div style="font-size:12px;font-weight:700;color:var(--text-muted);margin-bottom:8px;">💡 RECOMMENDATIONS</div>
      <div style="display:flex;flex-direction:column;gap:8px;">
        ${recs.map(rc => `<div style="font-size:13px;padding:8px 12px;background:var(--surface2);border-radius:var(--radius-sm);border:1px solid var(--border);">${rc.icon} ${rc.text}</div>`).join('')}
      </div>
    </div>
  `;
  panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function renderParamRow(name, value, unit, riskLevel, max, higher = true) {
  const pct = Math.min(100, Math.round((value / max) * 100));
  return `
    <div class="param-row">
      <div>
        <div class="param-name">${name}</div>
        <div class="gauge-bar" style="width:120px;">
          <div class="gauge-fill" style="width:${pct}%;background:${riskColor(riskLevel)};"></div>
        </div>
      </div>
      <div style="text-align:right;">
        <div class="param-val" style="color:${riskColor(riskLevel)};">${value}</div>
        <div style="font-size:11px;color:var(--text-muted);">${unit}</div>
      </div>
    </div>`;
}

// ============================================================
// MAP
// ============================================================
let mapInited = false;
let leafletMap = null;

function initMap() {
  if (mapInited) return;
  mapInited = true;

  leafletMap = L.map('pollutionMap', {
    center: [21.2, 73.0],
    zoom: 9,
    zoomControl: true
  });

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap contributors',
    maxZoom: 18
  }).addTo(leafletMap);

  const riskEmoji = { SAFE: '🟢', MODERATE: '🟡', HIGH: '🟠', CRITICAL: '🔴' };

  DEMO_LOCATIONS.forEach(loc => {
    const r = CURRENT_READINGS[loc.id];
    const ra = RiskEngine.analyze(r);
    const emoji = riskEmoji[ra.overallRisk] || '⚪';
    const color = riskColor(ra.overallRisk);

    // Custom marker
    const markerIcon = L.divIcon({
      html: `<div style="
        background:${riskBgColor(ra.overallRisk)};
        border:2px solid ${color};
        border-radius:50%;
        width:36px;height:36px;
        display:flex;align-items:center;justify-content:center;
        font-size:18px;
        box-shadow:0 2px 8px rgba(0,0,0,.4);
        cursor:pointer;
      ">${emoji}</div>`,
      className: '',
      iconSize: [36, 36],
      iconAnchor: [18, 18]
    });

    const marker = L.marker([loc.lat, loc.lng], { icon: markerIcon }).addTo(leafletMap);

    marker.bindPopup(`
      <div class="map-popup" style="min-width:200px;">
        <div style="font-weight:700;font-size:14px;margin-bottom:8px;">${emoji} ${loc.name}</div>
        <table style="width:100%;font-size:12px;border-collapse:collapse;">
          <tr><td style="color:#666;padding:2px 0;">AQI</td><td style="font-weight:700;color:${color};">${r.aqi}</td></tr>
          <tr><td style="color:#666;padding:2px 0;">PM2.5</td><td>${r.pm25} µg/m³</td></tr>
          <tr><td style="color:#666;padding:2px 0;">PM10</td><td>${r.pm10} µg/m³</td></tr>
          <tr><td style="color:#666;padding:2px 0;">SO₂</td><td>${r.so2} µg/m³</td></tr>
          <tr><td style="color:#666;padding:2px 0;">Water QI</td><td>${r.waterQualityIndex}</td></tr>
          <tr><td style="color:#666;padding:2px 0;">Risk</td><td style="font-weight:700;color:${color};">${ra.overallRisk}</td></tr>
        </table>
        <div style="font-size:11px;color:#888;margin-top:8px;">${ra.explanation}</div>
      </div>
    `);
  });

  // Station list below map
  const listEl = document.getElementById('mapStationList');
  if (listEl) {
    listEl.innerHTML = DEMO_LOCATIONS.map(loc => {
      const r = CURRENT_READINGS[loc.id];
      const ra = RiskEngine.analyze(r);
      return `
        <div style="background:var(--surface2);border:1px solid ${riskColor(ra.overallRisk)};border-radius:var(--radius-sm);padding:10px;cursor:pointer;"
          onclick="leafletMap.setView([${loc.lat},${loc.lng}],12)">
          <div style="font-weight:600;font-size:13px;">${riskEmoji[ra.overallRisk]} ${loc.name}</div>
          <div style="font-size:12px;color:var(--text-muted);">AQI: ${r.aqi} · Risk: <span style="color:${riskColor(ra.overallRisk)};font-weight:700;">${ra.overallRisk}</span></div>
        </div>`;
    }).join('');
  }
}

// ============================================================
// HISTORICAL ANALYSIS
// ============================================================
let histInited = false;

function initHistoryCharts() {
  if (!histInited) {
    histInited = true;
    updateHistoryCharts();
  }
}

function updateHistoryCharts() {
  const locId  = document.getElementById('histLocation').value;
  const period = parseInt(document.getElementById('histPeriod').value);
  const allData = HISTORICAL_DATA[locId];

  // Filter by period
  const cutoff = new Date('2024-06-15T10:00:00').getTime() - period * 24 * 3600 * 1000;
  const data = allData.filter(d => new Date(d.timestamp).getTime() >= cutoff);

  // Sample to ~40 points max for clarity
  const step = Math.max(1, Math.floor(data.length / 40));
  const sampled = data.filter((_, i) => i % step === 0);

  const labels = sampled.map(d => fmtDateShort(d.timestamp));

  // Chart 1: AQI trend
  if (Charts.histAqi) Charts.histAqi.destroy();
  Charts.histAqi = new Chart(document.getElementById('histAqiChart'), {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'AQI',
        data: sampled.map(d => d.aqi),
        borderColor: '#22c55e',
        backgroundColor: 'rgba(34,197,94,.1)',
        fill: true,
        tension: 0.4,
        pointRadius: 2,
        pointHoverRadius: 5
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { position: 'top' } },
      scales: {
        y: { beginAtZero: false, grid: { color: '#2e3a52' },
          annotation: { lines: [{ y: 100, borderColor: '#f59e0b', label: { content: 'Moderate', enabled: true } }] }
        },
        x: { grid: { display: false }, ticks: { maxTicksLimit: 10 } }
      }
    }
  });

  // Chart 2: Multi-parameter trend
  if (Charts.histMulti) Charts.histMulti.destroy();
  Charts.histMulti = new Chart(document.getElementById('histMultiChart'), {
    type: 'line',
    data: {
      labels,
      datasets: [
        { label: 'PM2.5', data: sampled.map(d=>d.pm25), borderColor: '#f97316', tension: 0.4, pointRadius: 1, borderWidth: 2 },
        { label: 'PM10',  data: sampled.map(d=>d.pm10), borderColor: '#3b82f6', tension: 0.4, pointRadius: 1, borderWidth: 2 },
        { label: 'SO₂',   data: sampled.map(d=>d.so2),  borderColor: '#f59e0b', tension: 0.4, pointRadius: 1, borderWidth: 2 },
        { label: 'NO₂',   data: sampled.map(d=>d.no2),  borderColor: '#a78bfa', tension: 0.4, pointRadius: 1, borderWidth: 2 }
      ]
    },
    options: {
      responsive: true,
      plugins: { legend: { position: 'top' } },
      scales: { y: { beginAtZero: false, grid: { color: '#2e3a52' } }, x: { grid: { display: false }, ticks: { maxTicksLimit: 10 } } }
    }
  });

  // Chart 3: Location comparison (bar)
  const locNames = { vapi: 'Vapi', sarigam: 'Sarigam', panoli: 'Panoli', ankleshwar: 'Ankleshwar', bharuch: 'Bharuch' };
  const locIds = Object.keys(CURRENT_READINGS);
  if (Charts.histCompare) Charts.histCompare.destroy();
  Charts.histCompare = new Chart(document.getElementById('histCompareChart'), {
    type: 'bar',
    data: {
      labels: locIds.map(id => locNames[id] || id),
      datasets: [
        { label: 'AQI',   data: locIds.map(id => CURRENT_READINGS[id].aqi),  backgroundColor: locIds.map(id => riskBgColor(CURRENT_READINGS[id].risk)), borderColor: locIds.map(id => riskColor(CURRENT_READINGS[id].risk)), borderWidth: 2, borderRadius: 5 },
        { label: 'PM2.5', data: locIds.map(id => CURRENT_READINGS[id].pm25), backgroundColor: 'rgba(249,115,22,.4)', borderColor: '#f97316', borderWidth: 2, borderRadius: 5 }
      ]
    },
    options: {
      responsive: true,
      plugins: { legend: { position: 'top' } },
      scales: { y: { beginAtZero: true, grid: { color: '#2e3a52' } }, x: { grid: { display: false } } }
    }
  });

  // Chart 4: Water quality trend
  if (Charts.histWater) Charts.histWater.destroy();
  Charts.histWater = new Chart(document.getElementById('histWaterChart'), {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Water Quality Index',
        data: sampled.map(d => d.waterQualityIndex),
        borderColor: '#06b6d4',
        backgroundColor: 'rgba(6,182,212,.1)',
        fill: true,
        tension: 0.4,
        pointRadius: 2
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { position: 'top' } },
      scales: { y: { beginAtZero: false, min: 20, max: 100, grid: { color: '#2e3a52' } }, x: { grid: { display: false }, ticks: { maxTicksLimit: 10 } } }
    }
  });
}

// ============================================================
// ALERTS
// ============================================================
function initAlerts() {
  const container = document.getElementById('alertsContainer');
  const severityOrder = { CRITICAL: 0, HIGH: 1, MODERATE: 2 };
  const sorted = [...DEMO_ALERTS].sort((a, b) => (severityOrder[a.severity] || 3) - (severityOrder[b.severity] || 3));

  const active = DEMO_ALERTS.filter(a => a.status === 'ACTIVE');
  const acked  = DEMO_ALERTS.filter(a => a.status === 'ACKNOWLEDGED');

  // Summary badges
  const counts = { CRITICAL: 0, HIGH: 0, MODERATE: 0 };
  active.forEach(a => counts[a.severity] = (counts[a.severity] || 0) + 1);
  document.getElementById('alertSummaryBadges').innerHTML = Object.entries(counts)
    .filter(([,c]) => c > 0)
    .map(([s, c]) => `<span class="badge badge-${s.toLowerCase()}">${c} ${s}</span>`)
    .join('');

  container.innerHTML = `
    <div style="font-size:13px;font-weight:700;color:var(--text-muted);margin-bottom:10px;">ACTIVE ALERTS (${active.length})</div>
    ${sorted.filter(a => a.status === 'ACTIVE').map(a => renderAlertCard(a)).join('')}
    ${acked.length > 0 ? `
      <div style="font-size:13px;font-weight:700;color:var(--text-muted);margin:20px 0 10px;">ACKNOWLEDGED (${acked.length})</div>
      ${acked.map(a => renderAlertCard(a, true)).join('')}
    ` : ''}
  `;
}

function renderAlertCard(alert, acknowledged = false) {
  const icons = { CRITICAL: '🔴', HIGH: '🟠', MODERATE: '🟡' };
  return `
    <div class="alert-card ${alert.severity.toLowerCase()}" style="${acknowledged ? 'opacity:0.6;' : ''}">
      <div class="alert-icon">${icons[alert.severity] || '⚪'}</div>
      <div class="alert-body">
        <div class="alert-title">
          <span class="badge badge-${alert.severity.toLowerCase()}">${alert.severity}</span>
          &nbsp; ${alert.location} — ${alert.parameter}
        </div>
        <div class="alert-meta">
          Value: <strong>${alert.value}${alert.unit}</strong> · Threshold: ${alert.threshold}${alert.unit}
        </div>
        <div class="alert-meta" style="margin-top:4px;">${alert.reason}</div>
        <div class="alert-time">🕐 ${fmtDate(alert.time)}</div>
      </div>
      ${acknowledged ? '<span class="alert-ack">✓ Acknowledged</span>' : ''}
    </div>`;
}

// ============================================================
// ECOAI ASSISTANT
// ============================================================
let ecoAIInited = false;

function initEcoAI() {
  if (ecoAIInited) return;
  ecoAIInited = true;

  // LangFlow visualisation
  document.getElementById('langflowViz').innerHTML = [
    { cls: 'input',  label: '💬 Chat Input' },
    { cls: 'agent',  label: '🤖 EcoGuard Agent' },
    { cls: 'rag',    label: '📚 RAG Retrieval' },
    { cls: 'model',  label: '🔵 IBM Granite' },
    { cls: 'agent',  label: '⚡ Environmental Analysis' },
    { cls: 'output', label: '💡 Recommendation + Output' }
  ].map((node, i, arr) => `
    <div class="lf-node ${node.cls}">${node.label}</div>
    ${i < arr.length - 1 ? '<span class="lf-arrow">→</span>' : ''}
  `).join('');

  // Architecture sidebar
  document.getElementById('archFlow').innerHTML = [
    { cls: 'highlight', label: '👤 User Query' },
    { cls: '',          label: 'EcoGuard Dashboard' },
    { cls: 'highlight', label: '🤖 Environmental Agent' },
    { cls: '',          label: '🔄 LangFlow' },
    { cls: '',          label: '📚 RAG Knowledge Base' },
    { cls: 'ibm',       label: '🔵 IBM Granite' },
    { cls: '',          label: '📊 Pollution Analysis' },
    { cls: 'highlight', label: '💡 Insight + Recommendation' }
  ].map((node, i, arr) => `
    <div class="arch-node ${node.cls}" style="margin-bottom:0;">${node.label}</div>
    ${i < arr.length - 1 ? '<div class="arch-arrow">↓</div>' : ''}
  `).join('');

  // RAG topics
  document.getElementById('ragTopics').innerHTML = RAG_KNOWLEDGE.map(k =>
    `<span class="source-tag" style="font-size:11px;">${k.topic}</span>`
  ).join('');

  // Quick questions
  const questions = [
    'Which location has the highest pollution?',
    'Why is Ankleshwar high risk?',
    'Compare Vapi and Ankleshwar',
    'What is PM2.5?',
    'What environmental action is recommended?',
    'Explain the current pollution situation',
    'What is the water quality status?',
    'Show active alerts'
  ];
  document.getElementById('quickQuestions').innerHTML = questions.map(q =>
    `<button onclick="askQuickQuestion('${q}')">${q}</button>`
  ).join('');

  // Welcome message
  addAIMessage({
    title: 'EcoAI Environmental Assistant',
    text: '👋 Hello! I am the **EcoAI Environmental Assistant** for the Golden Corridor.\n\nI use **IBM Granite** and **RAG-based knowledge retrieval** to answer your environmental questions.\n\nYou can ask me about:\n• Current pollution levels at any location\n• Why a location has a specific risk classification\n• Pollution comparisons between locations\n• What specific parameters like PM2.5 or SO₂ mean\n• Environmental recommendations\n\nHow can I help you today?',
    sources: []
  });
}

function askQuickQuestion(q) {
  document.getElementById('chatInput').value = q;
  sendChatMessage();
}

function handleChatKey(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendChatMessage();
  }
}

function sendChatMessage() {
  const input = document.getElementById('chatInput');
  const query = input.value.trim();
  if (!query) return;
  input.value = '';

  // Add user message
  addUserMessage(query);

  // Show typing indicator
  const typingId = addTypingIndicator();

  // Simulate network delay (IBM Granite processing)
  setTimeout(() => {
    removeTypingIndicator(typingId);
    const response = EcoAI.query(query);
    addAIMessage(response);
  }, 800 + Math.random() * 600);
}

function addUserMessage(text) {
  const messages = document.getElementById('chatMessages');
  const div = document.createElement('div');
  div.className = 'msg user';
  div.innerHTML = `
    <div class="msg-avatar">👤</div>
    <div class="msg-bubble">${escapeHtml(text)}</div>
  `;
  messages.appendChild(div);
  messages.scrollTop = messages.scrollHeight;
}

function addAIMessage(response) {
  const messages = document.getElementById('chatMessages');
  const div = document.createElement('div');
  div.className = 'msg ai';
  div.innerHTML = `
    <div class="msg-avatar">🌿</div>
    <div class="msg-bubble">
      ${response.title ? `<div class="msg-title">📍 ${response.title}</div>` : ''}
      <div>${EcoAI.formatResponse(response.text)}</div>
      ${response.sources && response.sources.length > 0 ? `
        <div class="msg-sources">
          <span>📚 RAG Sources: </span>
          ${response.sources.map(s => `<span class="source-tag">${s.topic}</span>`).join('')}
        </div>` : ''}
      <div style="font-size:10px;color:var(--text-sub);margin-top:6px;">🔵 Powered by IBM Granite · EcoGuard Environmental Agent</div>
    </div>
  `;
  messages.appendChild(div);
  messages.scrollTop = messages.scrollHeight;
}

function addTypingIndicator() {
  const messages = document.getElementById('chatMessages');
  const div = document.createElement('div');
  div.className = 'msg ai';
  div.id = 'typing-' + Date.now();
  div.innerHTML = `
    <div class="msg-avatar">🌿</div>
    <div class="msg-bubble">
      <div style="font-size:11px;color:var(--text-sub);margin-bottom:4px;">IBM Granite · Analyzing…</div>
      <div class="typing"><span></span><span></span><span></span></div>
    </div>
  `;
  messages.appendChild(div);
  messages.scrollTop = messages.scrollHeight;
  return div.id;
}

function removeTypingIndicator(id) {
  const el = document.getElementById(id);
  if (el) el.remove();
}

function escapeHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

// ============================================================
// ABOUT PAGE
// ============================================================
function initAbout() {
  // Tech stack
  const techs = [
    { label: 'IBM Granite', color: '#3b82f6' },
    { label: 'LangFlow',    color: '#a78bfa' },
    { label: 'RAG',         color: '#f59e0b' },
    { label: 'JavaScript',  color: '#eab308' },
    { label: 'HTML / CSS',  color: '#f97316' },
    { label: 'Chart.js',    color: '#22c55e' },
    { label: 'Leaflet',     color: '#16a34a' },
    { label: 'OpenStreetMap', color: '#06b6d4' },
    { label: 'RAG / FAISS', color: '#f59e0b' },
    { label: 'Agentic AI',  color: '#ec4899' },
    { label: 'Python FastAPI', color: '#3b82f6' }
  ];
  document.getElementById('techStack').innerHTML = techs.map(t =>
    `<span style="background:rgba(255,255,255,.05);border:1px solid ${t.color};color:${t.color};padding:4px 12px;border-radius:20px;font-size:12px;font-weight:600;">${t.label}</span>`
  ).join('');

  // Architecture
  document.getElementById('aboutArch').innerHTML = [
    { cls: '', label: '👤 User' },
    { cls: 'highlight', label: '🌿 EcoGuard Web App' },
    { cls: 'highlight', label: '🤖 Environmental Agent' },
    { cls: '', label: '🔄 LangFlow' },
    { cls: '', label: '📚 RAG Knowledge Base' },
    { cls: 'ibm', label: '🔵 IBM Granite' },
    { cls: '', label: '📊 Pollution Data' },
    { cls: '', label: '⚡ Risk Analysis' },
    { cls: 'highlight', label: '💡 Environmental Insight' },
    { cls: 'highlight', label: '✅ Recommendation' }
  ].map((node, i, arr) => `
    <div class="arch-node ${node.cls}">${node.label}</div>
    ${i < arr.length - 1 ? '<div class="arch-arrow">↓</div>' : ''}
  `).join('');

  // Features
  const features = [
    { icon: '📊', label: 'Environmental Dashboard', desc: '6-card summary with AQI, PM2.5, PM10, alerts, risk zones' },
    { icon: '📡', label: 'Live Monitoring', desc: '5 stations with full air and water parameter readings' },
    { icon: '🗺️', label: 'Interactive Pollution Map', desc: 'Leaflet + OSM with risk-colour markers and popups' },
    { icon: '📈', label: 'Historical Analysis', desc: '4 Chart.js charts with location/period filters' },
    { icon: '🚨', label: 'Alert System', desc: 'Threshold-based alerts for air and water parameters' },
    { icon: '🤖', label: 'EcoAI Assistant', desc: 'IBM Granite + RAG-powered environmental chatbot' },
    { icon: '⚡', label: 'Risk Detection Engine', desc: 'Rule-based SAFE/MODERATE/HIGH/CRITICAL classifier' },
    { icon: '💡', label: 'AI Recommendations', desc: 'Context-aware environmental action recommendations' },
    { icon: '📚', label: 'RAG Knowledge Base', desc: '10 environmental knowledge chunks for context retrieval' },
    { icon: '🔄', label: 'LangFlow Workflow', desc: 'Visual AI pipeline: Input → Agent → RAG → Granite → Output' }
  ];
  document.getElementById('featureList').innerHTML = features.map(f => `
    <div style="display:flex;gap:10px;padding:10px;background:var(--surface2);border-radius:var(--radius-sm);font-size:13px;">
      <span style="font-size:18px;">${f.icon}</span>
      <div>
        <div style="font-weight:600;">${f.label}</div>
        <div style="color:var(--text-muted);font-size:12px;">${f.desc}</div>
      </div>
    </div>
  `).join('');
}

// ============================================================
// INITIALISE ALL PAGES ON LOAD
// ============================================================
window.addEventListener('DOMContentLoaded', () => {
  initHome();
  initDashboard();
  initMonitoring();
  initAlerts();
});
