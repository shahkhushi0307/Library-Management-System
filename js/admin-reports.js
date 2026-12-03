// Admin Reports, Charts, and Export logic (Member 4)
// Pure CSS/Canvas charts — no external chart library
'use strict';

document.addEventListener('DOMContentLoaded', () => {
  renderSidebar('reports');
  setDefaultDateRange();
  drawAllCharts();
  renderPopularBooks();
  renderReportQueue();
  renderScheduleList();
  renderRecentExports();
  initReportToolbar();
  initCustomReportForm();
  initScheduleForm();
  initClearExports();
});

/* ── Date Range ───────────────────────────────────────────────────── */
function setDefaultDateRange() {
  const to   = new Date();
  const from = new Date();
  from.setDate(from.getDate() - 30);
  document.getElementById('date-from').value = from.toISOString().split('T')[0];
  document.getElementById('date-to').value   = to.toISOString().split('T')[0];
  document.getElementById('cr-from').value   = from.toISOString().split('T')[0];
  document.getElementById('cr-to').value     = to.toISOString().split('T')[0];
}

/* ── Toolbar ──────────────────────────────────────────────────────── */
function initReportToolbar() {
  document.getElementById('apply-range-btn').addEventListener('click', () => {
    drawAllCharts();
    showToast('Date range applied.', 'success');
  });

  document.getElementById('export-csv-btn').addEventListener('click', () => {
    exportCSV(buildCirculationCSV(), 'circulation-report.csv');
    addRecentExport({ name: 'Circulation Report', format: 'CSV' });
    showToast('CSV exported.', 'success');
    renderRecentExports();
  });

  document.getElementById('export-pdf-btn').addEventListener('click', () => {
    showToast('PDF export triggered (opens print dialog).', 'success');
    addRecentExport({ name: 'Full Report', format: 'PDF' });
    renderRecentExports();
    setTimeout(() => window.print(), 300);
  });

  document.getElementById('print-btn').addEventListener('click', () => window.print());

  document.getElementById('export-report-btn').addEventListener('click', () => {
    exportCSV(buildCirculationCSV(), 'full-report.csv');
    addRecentExport({ name: 'Full Export', format: 'CSV' });
    showToast('Full report exported.', 'success');
    renderRecentExports();
  });
}

/* ── Custom Report Form ───────────────────────────────────────────── */
function initCustomReportForm() {
  document.getElementById('custom-report-form').addEventListener('submit', e => {
    e.preventDefault();
    const type   = document.getElementById('cr-type').value;
    const format = document.getElementById('cr-format').value;
    const from   = document.getElementById('cr-from').value;
    const to     = document.getElementById('cr-to').value;

    // Add to queue
    const qEntry = addToReportQueue({ name: labelFor(type), format, from, to });
    showToast(`"${labelFor(type)}" queued for generation.`, 'success');
    renderReportQueue();

    if (format === 'table') {
      renderCustomReportTable(type, from, to);
    } else if (format === 'csv') {
      setTimeout(() => {
        exportCSV(buildReportCSV(type), `${type}-report.csv`);
        addRecentExport({ name: labelFor(type), format: 'CSV' });
        renderRecentExports();
        showToast(`"${labelFor(type)}" CSV downloaded.`, 'success');
        renderReportQueue();
      }, 2100);
    } else {
      setTimeout(() => {
        addRecentExport({ name: labelFor(type), format: 'PDF' });
        renderRecentExports();
        showToast(`"${labelFor(type)}" ready. Opening print dialog.`, 'success');
        renderReportQueue();
        window.print();
      }, 2100);
    }
  });
}

function renderCustomReportTable(type, from, to) {
  const out = document.getElementById('custom-report-output');
  const data = getReportData(type);

  if (!data.length) {
    out.innerHTML = '<p style="color:var(--text-3);font-size:.85rem;">No data for this report.</p>';
    return;
  }

  const headers = Object.keys(data[0]);
  out.innerHTML = `
    <div style="margin-top:.5rem;font-size:.8rem;color:var(--text-2);margin-bottom:.5rem;">
      Showing ${data.length} record(s) · ${from || 'all time'} → ${to || 'now'}
    </div>
    <div class="table-wrap">
      <table>
        <thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead>
        <tbody>${data.map(row => `<tr>${headers.map(h => `<td>${escHtml(String(row[h] ?? '—'))}</td>`).join('')}</tr>`).join('')}</tbody>
      </table>
    </div>`;
}

/* ── Schedule Form ────────────────────────────────────────────────── */
function initScheduleForm() {
  document.getElementById('schedule-form').addEventListener('submit', e => {
    e.preventDefault();
    const report = document.getElementById('sch-report').value;
    const freq   = document.getElementById('sch-freq').value;
    const email  = document.getElementById('sch-email').value.trim();
    if (!email) { showToast('Email is required for scheduling.', 'warning'); return; }
    addReportSchedule({ report: labelFor(report), freq, email });
    showToast(`"${labelFor(report)}" scheduled ${freq} → ${email}`, 'success');
    renderScheduleList();
    document.getElementById('schedule-form').reset();
  });
}

function renderScheduleList() {
  const list = document.getElementById('schedule-list');
  const schedules = getReportSchedules();
  if (!schedules.length) { list.innerHTML = ''; return; }
  list.innerHTML = `
    <div style="margin-top:.5rem;display:flex;flex-direction:column;gap:.5rem;">
      ${schedules.map(s => `
        <div class="report-queue-item">
          <span class="rq-name">${s.report}</span>
          <span class="rq-meta">${s.freq} → ${s.email}</span>
          <button class="btn btn-ghost btn-xs del-schedule-btn" data-id="${s.id}">✕</button>
        </div>`).join('')}
    </div>`;
  list.querySelectorAll('.del-schedule-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      removeReportSchedule(btn.dataset.id);
      showToast('Schedule removed.', 'success');
      renderScheduleList();
    });
  });
}

/* ── Report Queue ─────────────────────────────────────────────────── */
function renderReportQueue() {
  const body  = document.getElementById('report-queue-body');
  const badge = document.getElementById('queue-badge');
  const queue = getReportQueue();
  badge.textContent = queue.length;
  if (!queue.length) {
    body.innerHTML = '<p style="font-size:.85rem;color:var(--text-3);text-align:center;padding:.5rem 0;">No reports queued.</p>';
    return;
  }
  body.innerHTML = queue.map(r => `
    <div class="report-queue-item">
      <span class="rq-name">${r.name}</span>
      <span class="rq-meta">${r.format} · ${formatTime(r.queued)}</span>
      <span class="badge ${r.status === 'ready' ? 'badge-green' : 'badge-amber'}">${r.status}</span>
    </div>`).join('');
}

/* ── Recent Exports ───────────────────────────────────────────────── */
function renderRecentExports() {
  const body = document.getElementById('recent-exports-body');
  const exports = getRecentExports();
  if (!exports.length) {
    body.innerHTML = '<p style="font-size:.85rem;color:var(--text-3);text-align:center;">No recent exports.</p>';
    return;
  }
  body.innerHTML = exports.map(ex => `
    <div class="report-queue-item">
      <span class="rq-name">${ex.name}</span>
      <span class="badge ${ex.format === 'CSV' ? 'badge-green' : 'badge-blue'}">${ex.format}</span>
      <span class="rq-meta">${formatTime(ex.time)}</span>
    </div>`).join('');
}

function initClearExports() {
  document.getElementById('clear-exports-btn').addEventListener('click', () => {
    lsSet('recent_exports', []);
    renderRecentExports();
    showToast('Export history cleared.', 'success');
  });
}

/* ================================================================
   CHARTS — Pure Canvas, no external library
   ================================================================ */
function drawAllCharts() {
  drawBarChart('chart-circulation',   circulationTrendData(),   { label: 'Checkouts', color: '#6366f1' });
  drawLineChart('chart-patron',        patronActivityData(),     { label: 'Active Patrons', color: '#22c55e' });
  drawDonutChart('chart-overdue',      overdueData());
  drawAreaChart('chart-collection',    collectionGrowthData(),   { label: 'Total Books', color: '#3b82f6' });
  drawGroupedBar('chart-ebook-vs-physical', ebookVsPhysicalData());
}

/* ── Helpers: canvas sizing ───────────────────────────────────────── */
function setupCanvas(id, h = 180) {
  const canvas = document.getElementById(id);
  if (!canvas) return null;
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.parentElement.getBoundingClientRect();
  const w    = rect.width || 300;
  canvas.width  = w * dpr;
  canvas.height = h * dpr;
  canvas.style.width  = w + 'px';
  canvas.style.height = h + 'px';
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w, h);
  return { ctx, w, h };
}

/* ── Bar Chart ────────────────────────────────────────────────────── */
function drawBarChart(id, data, { label, color }) {
  const c = setupCanvas(id);
  if (!c) return;
  const { ctx, w, h } = c;
  const pad = { t: 20, r: 10, b: 36, l: 36 };
  const cw = w - pad.l - pad.r;
  const ch = h - pad.t - pad.b;
  const max = Math.max(...data.values, 1);
  const bw  = cw / data.labels.length;

  // Grid lines
  ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = pad.t + ch - (i / 4) * ch;
    ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + cw, y); ctx.stroke();
    ctx.fillStyle = '#94a3b8'; ctx.font = '10px system-ui'; ctx.textAlign = 'right';
    ctx.fillText(Math.round((max * i) / 4), pad.l - 4, y + 3);
  }

  // Bars
  data.values.forEach((v, i) => {
    const bh = (v / max) * ch;
    const x  = pad.l + i * bw + bw * .15;
    const y  = pad.t + ch - bh;
    ctx.fillStyle = color;
    roundRect(ctx, x, y, bw * .7, bh, 3);
    ctx.fill();
    ctx.fillStyle = '#475569'; ctx.font = '9px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(data.labels[i], pad.l + i * bw + bw / 2, h - pad.b + 14);
  });
}

/* ── Line Chart ───────────────────────────────────────────────────── */
function drawLineChart(id, data, { label, color }) {
  const c = setupCanvas(id);
  if (!c) return;
  const { ctx, w, h } = c;
  const pad = { t: 20, r: 10, b: 36, l: 36 };
  const cw = w - pad.l - pad.r;
  const ch = h - pad.t - pad.b;
  const max = Math.max(...data.values, 1);
  const step = cw / (data.labels.length - 1 || 1);

  ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = pad.t + ch - (i / 4) * ch;
    ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + cw, y); ctx.stroke();
    ctx.fillStyle = '#94a3b8'; ctx.font = '10px system-ui'; ctx.textAlign = 'right';
    ctx.fillText(Math.round((max * i) / 4), pad.l - 4, y + 3);
  }

  const pts = data.values.map((v, i) => ({ x: pad.l + i * step, y: pad.t + ch - (v / max) * ch }));

  ctx.strokeStyle = color; ctx.lineWidth = 2.5;
  ctx.beginPath(); pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)); ctx.stroke();

  // Dots
  pts.forEach(p => {
    ctx.beginPath(); ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
  });

  // Labels
  ctx.fillStyle = '#475569'; ctx.font = '9px system-ui'; ctx.textAlign = 'center';
  data.labels.forEach((l, i) => ctx.fillText(l, pad.l + i * step, h - pad.b + 14));
}

/* ── Area Chart ───────────────────────────────────────────────────── */
function drawAreaChart(id, data, { label, color }) {
  const c = setupCanvas(id);
  if (!c) return;
  const { ctx, w, h } = c;
  const pad = { t: 20, r: 10, b: 36, l: 42 };
  const cw = w - pad.l - pad.r;
  const ch = h - pad.t - pad.b;
  const max = Math.max(...data.values, 1);
  const step = cw / (data.labels.length - 1 || 1);

  ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = pad.t + ch - (i / 4) * ch;
    ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + cw, y); ctx.stroke();
    ctx.fillStyle = '#94a3b8'; ctx.font = '10px system-ui'; ctx.textAlign = 'right';
    ctx.fillText(Math.round((max * i) / 4), pad.l - 4, y + 3);
  }

  const pts = data.values.map((v, i) => ({ x: pad.l + i * step, y: pad.t + ch - (v / max) * ch }));

  // Fill
  const grad = ctx.createLinearGradient(0, pad.t, 0, pad.t + ch);
  grad.addColorStop(0, color + '44');
  grad.addColorStop(1, color + '00');
  ctx.beginPath();
  pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
  ctx.lineTo(pts[pts.length - 1].x, pad.t + ch);
  ctx.lineTo(pts[0].x, pad.t + ch);
  ctx.closePath();
  ctx.fillStyle = grad; ctx.fill();

  // Line
  ctx.strokeStyle = color; ctx.lineWidth = 2.5;
  ctx.beginPath(); pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)); ctx.stroke();

  ctx.fillStyle = '#475569'; ctx.font = '9px system-ui'; ctx.textAlign = 'center';
  data.labels.forEach((l, i) => ctx.fillText(l, pad.l + i * step, h - pad.b + 14));
}

/* ── Donut Chart ──────────────────────────────────────────────────── */
function drawDonutChart(id, data) {
  const c = setupCanvas(id, 160);
  if (!c) return;
  const { ctx, w, h } = c;
  const cx = w / 2, cy = h / 2;
  const outerR = Math.min(w, h) / 2 - 8;
  const innerR = outerR * .55;
  const total  = data.values.reduce((a, b) => a + b, 0) || 1;
  let angle    = -Math.PI / 2;

  data.values.forEach((v, i) => {
    const sweep = (v / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, outerR, angle, angle + sweep);
    ctx.closePath();
    ctx.fillStyle = data.colors[i];
    ctx.fill();
    angle += sweep;
  });

  // Hole
  ctx.beginPath(); ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
  ctx.fillStyle = '#fff'; ctx.fill();

  // Centre label
  ctx.fillStyle = '#0f172a'; ctx.textAlign = 'center';
  ctx.font = 'bold 20px system-ui'; ctx.fillText(total, cx, cy + 4);
  ctx.font = '10px system-ui'; ctx.fillStyle = '#94a3b8'; ctx.fillText('total', cx, cy + 17);

  // Legend
  const legend = document.getElementById('overdue-legend');
  if (legend) {
    legend.innerHTML = data.labels.map((l, i) => `
      <div class="donut-legend-item">
        <div class="donut-legend-dot" style="background:${data.colors[i]};"></div>
        <span>${l} <strong>${data.values[i]}</strong></span>
      </div>`).join('');
  }
}

/* ── Grouped Bar (E-Book vs Physical) ────────────────────────────── */
function drawGroupedBar(id, data) {
  const c = setupCanvas(id);
  if (!c) return;
  const { ctx, w, h } = c;
  const pad = { t: 20, r: 10, b: 36, l: 36 };
  const cw  = w - pad.l - pad.r;
  const ch  = h - pad.t - pad.b;
  const max = Math.max(...data.groups.flatMap(g => g.values), 1);
  const gw  = cw / data.labels.length;
  const nSeries = data.groups.length;

  ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = pad.t + ch - (i / 4) * ch;
    ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + cw, y); ctx.stroke();
    ctx.fillStyle = '#94a3b8'; ctx.font = '10px system-ui'; ctx.textAlign = 'right';
    ctx.fillText(Math.round((max * i) / 4), pad.l - 4, y + 3);
  }

  data.labels.forEach((label, gi) => {
    const groupX = pad.l + gi * gw;
    const bw = gw / (nSeries + 1);
    data.groups.forEach((series, si) => {
      const v  = series.values[gi];
      const bh = (v / max) * ch;
      const x  = groupX + (si + .5) * bw;
      const y  = pad.t + ch - bh;
      ctx.fillStyle = series.color;
      roundRect(ctx, x, y, bw * .85, bh, 3); ctx.fill();
    });
    ctx.fillStyle = '#475569'; ctx.font = '9px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(label, groupX + gw / 2, h - pad.b + 14);
  });

  // Legend
  const legendX = pad.l + 4;
  data.groups.forEach((s, i) => {
    ctx.fillStyle = s.color; ctx.fillRect(legendX + i * 70, 4, 10, 10);
    ctx.fillStyle = '#475569'; ctx.font = '9px system-ui'; ctx.textAlign = 'left';
    ctx.fillText(s.label, legendX + i * 70 + 13, 13);
  });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/* ================================================================
   DATA GENERATORS
   ================================================================ */
function circulationTrendData() {
  const labels = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const values = labels.map(() => Math.floor(Math.random() * 25) + 5);
  return { labels, values };
}
function patronActivityData() {
  const labels = ['W1','W2','W3','W4','W5','W6','W7','W8'];
  const values = labels.map((_, i) => 20 + i * 3 + Math.floor(Math.random() * 8));
  return { labels, values };
}
function overdueData() {
  const logs = getCirculationLogs();
  const overdue  = logs.filter(l => l.status === 'overdue').length  || 4;
  const active   = logs.filter(l => l.status === 'active').length   || 12;
  const returned = logs.filter(l => l.status === 'returned').length || 8;
  return {
    labels: ['Overdue','Active','Returned'],
    values: [overdue, active, returned],
    colors: ['#ef4444','#22c55e','#94a3b8'],
  };
}
function collectionGrowthData() {
  const labels = ['Jan','Feb','Mar','Apr','May','Jun','Jul'];
  let v = 1100;
  const values = labels.map(() => { v += Math.floor(Math.random() * 30) + 5; return v; });
  return { labels, values };
}
function ebookVsPhysicalData() {
  const labels = ['Jan','Feb','Mar','Apr','May','Jun'];
  return {
    labels,
    groups: [
      { label: 'E-Books',  color: '#6366f1', values: labels.map(() => Math.floor(Math.random() * 60) + 20) },
      { label: 'Physical', color: '#22c55e', values: labels.map(() => Math.floor(Math.random() * 90) + 30) },
    ],
  };
}

/* ── Popular Books ────────────────────────────────────────────────── */
function renderPopularBooks() {
  const list = document.getElementById('popular-books-list');
  const books = [
    { title: 'Atomic Habits',         checkouts: 142 },
    { title: 'Sapiens',               checkouts: 128 },
    { title: 'The Midnight Library',  checkouts: 115 },
    { title: 'The Alchemist',         checkouts:  98 },
    { title: 'Educated',              checkouts:  87 },
    { title: 'The Great Gatsby',      checkouts:  81 },
    { title: 'Dune',                  checkouts:  74 },
  ];
  list.innerHTML = books.map((b, i) => `
    <li>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:.5rem;">
        <span>${b.title}</span>
        <span style="font-weight:700;color:var(--accent);white-space:nowrap;">${b.checkouts}</span>
      </div>
      <div class="progress-wrap" style="margin-top:.3rem;">
        <div class="progress-bar" style="width:${Math.round((b.checkouts / books[0].checkouts) * 100)}%;"></div>
      </div>
    </li>`).join('');
}

/* ================================================================
   CSV / EXPORT
   ================================================================ */
function buildCirculationCSV() {
  const rows = [['Loan ID','Patron','Book','Action','Issued','Due','Status']];
  getCirculationLogs().forEach(l => rows.push([l.id, l.patron, l.book, l.action, l.issued, l.due, l.status]));
  return rows;
}
function buildReportCSV(type) {
  return getReportData(type).map(row => Object.values(row));
}
function getReportData(type) {
  switch (type) {
    case 'circulation': return getCirculationLogs().map(l => ({ ID: l.id, Patron: l.patron, Book: l.book, Action: l.action, Issued: l.issued, Due: l.due, Status: l.status }));
    case 'patron':      return getPatrons().map(p => ({ ID: p.id, Name: p.name, Email: p.email, Active: p.active ? 'Yes' : 'No' }));
    case 'overdue':     return getCirculationLogs().filter(l => l.status === 'overdue').map(l => ({ ID: l.id, Patron: l.patron, Book: l.book, Due: l.due }));
    case 'collection':  return getEbooks().map(b => ({ ID: b.id, Title: b.title, Author: b.author, Genre: b.genre, Status: b.status, Downloads: b.downloads }));
    case 'ebook':       return getEbooks().map(b => ({ ID: b.id, Title: b.title, Downloads: b.downloads, Copies: b.copies, 'Loan(d)': b.loan, Status: b.status }));
    case 'holds':       return getHolds().map(h => ({ ID: h.id, Patron: h.patron, Title: h.title, Branch: h.branch, Placed: h.placed, Expires: h.expires, Status: h.status }));
    default:            return [];
  }
}
function exportCSV(rows, filename) {
  const csv = rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

/* ── Helpers ─────────────────────────────────────────────────────── */
function labelFor(key) {
  const map = { circulation:'Circulation Summary', patron:'Patron Activity', overdue:'Overdue Analysis', collection:'Collection Inventory', ebook:'E-Book Usage', holds:'Holds Report' };
  return map[key] || key;
}
function escHtml(str) {
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
// Expose lsSet for clear-exports button
function lsSet(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}
