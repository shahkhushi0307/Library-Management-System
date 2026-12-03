// Admin Reports, Charts, and Export logic (Member 4)
// Charts drawn with plain Canvas — no external library

document.addEventListener('DOMContentLoaded', function() {
  renderSidebar('reports');
  setDefaultDates();
  drawAllCharts();
  renderPopularBooks();
  renderReportQueue();
  renderScheduleList();
  renderRecentExports();
  setupReportToolbar();
  setupCustomReportForm();
  setupScheduleForm();
  setupClearExports();
});

// ---- Default Dates ----

function setDefaultDates() {
  var to   = new Date();
  var from = new Date();
  from.setDate(from.getDate() - 30);
  var fromStr = from.toISOString().split('T')[0];
  var toStr   = to.toISOString().split('T')[0];

  document.getElementById('date-from').value = fromStr;
  document.getElementById('date-to').value   = toStr;
  document.getElementById('cr-from').value   = fromStr;
  document.getElementById('cr-to').value     = toStr;
}

// ---- Report Toolbar ----

function setupReportToolbar() {
  document.getElementById('apply-range-btn').addEventListener('click', function() {
    drawAllCharts();
    showToast('Date range applied.', 'success');
  });

  document.getElementById('export-csv-btn').addEventListener('click', function() {
    exportCSV(buildCirculationCSV(), 'circulation-report.csv');
    addRecentExport({ name: 'Circulation Report', format: 'CSV' });
    showToast('CSV exported.', 'success');
    renderRecentExports();
  });

  document.getElementById('export-pdf-btn').addEventListener('click', function() {
    addRecentExport({ name: 'Full Report', format: 'PDF' });
    renderRecentExports();
    showToast('Opening print dialog for PDF.', 'success');
    setTimeout(function() { window.print(); }, 300);
  });

  document.getElementById('print-btn').addEventListener('click', function() {
    window.print();
  });

  document.getElementById('export-report-btn').addEventListener('click', function() {
    exportCSV(buildCirculationCSV(), 'full-report.csv');
    addRecentExport({ name: 'Full Export', format: 'CSV' });
    showToast('Full report exported.', 'success');
    renderRecentExports();
  });
}

// ---- Custom Report Form ----

function setupCustomReportForm() {
  document.getElementById('custom-report-form').addEventListener('submit', function(e) {
    e.preventDefault();

    var type   = document.getElementById('cr-type').value;
    var format = document.getElementById('cr-format').value;
    var from   = document.getElementById('cr-from').value;
    var to     = document.getElementById('cr-to').value;
    var name   = getReportLabel(type);

    addToReportQueue({ name: name, format: format, from: from, to: to });
    showToast('"' + name + '" queued.', 'success');
    renderReportQueue();

    if (format === 'table') {
      renderCustomTable(type, from, to);
    } else if (format === 'csv') {
      setTimeout(function() {
        exportCSV(buildReportCSV(type), type + '-report.csv');
        addRecentExport({ name: name, format: 'CSV' });
        renderRecentExports();
        renderReportQueue();
        showToast('"' + name + '" CSV downloaded.', 'success');
      }, 2100);
    } else {
      setTimeout(function() {
        addRecentExport({ name: name, format: 'PDF' });
        renderRecentExports();
        renderReportQueue();
        showToast('"' + name + '" ready. Opening print dialog.', 'success');
        window.print();
      }, 2100);
    }
  });
}

function renderCustomTable(type, from, to) {
  var out  = document.getElementById('custom-report-output');
  var data = getReportData(type);

  if (data.length === 0) {
    out.innerHTML = '<p style="color:#94a3b8;font-size:.85rem;">No data for this report.</p>';
    return;
  }

  var headers = Object.keys(data[0]);
  var headRow = '';
  for (var h = 0; h < headers.length; h++) {
    headRow += '<th>' + headers[h] + '</th>';
  }

  var bodyRows = '';
  for (var r = 0; r < data.length; r++) {
    bodyRows += '<tr>';
    for (var c = 0; c < headers.length; c++) {
      var val = data[r][headers[c]];
      bodyRows += '<td>' + escHtml(String(val !== undefined && val !== null ? val : '—')) + '</td>';
    }
    bodyRows += '</tr>';
  }

  out.innerHTML =
    '<div style="font-size:.8rem;color:#475569;margin-bottom:.5rem;">Showing ' + data.length + ' record(s) · ' + (from || 'all time') + ' → ' + (to || 'now') + '</div>' +
    '<div class="table-wrap"><table>' +
      '<thead><tr>' + headRow + '</tr></thead>' +
      '<tbody>' + bodyRows + '</tbody>' +
    '</table></div>';
}

// ---- Schedule Form ----

function setupScheduleForm() {
  document.getElementById('schedule-form').addEventListener('submit', function(e) {
    e.preventDefault();
    var report = document.getElementById('sch-report').value;
    var freq   = document.getElementById('sch-freq').value;
    var email  = document.getElementById('sch-email').value.trim();

    if (!email) {
      showToast('Email is required.', 'warning');
      return;
    }

    addReportSchedule({ report: getReportLabel(report), freq: freq, email: email });
    showToast('"' + getReportLabel(report) + '" scheduled ' + freq + '.', 'success');
    renderScheduleList();
    document.getElementById('schedule-form').reset();
  });
}

function renderScheduleList() {
  var list      = document.getElementById('schedule-list');
  var schedules = getReportSchedules();

  if (schedules.length === 0) {
    list.innerHTML = '';
    return;
  }

  var html = '<div style="margin-top:.5rem;display:flex;flex-direction:column;gap:.5rem;">';
  for (var i = 0; i < schedules.length; i++) {
    var s = schedules[i];
    html += '<div class="report-queue-item">';
    html += '<span class="rq-name">' + escHtml(s.report) + '</span>';
    html += '<span class="rq-meta">' + s.freq + ' → ' + s.email + '</span>';
    html += '<button class="btn btn-ghost btn-xs del-schedule-btn" data-id="' + s.id + '">✕</button>';
    html += '</div>';
  }
  html += '</div>';
  list.innerHTML = html;

  var delBtns = list.querySelectorAll('.del-schedule-btn');
  for (var j = 0; j < delBtns.length; j++) {
    delBtns[j].addEventListener('click', function() {
      removeReportSchedule(this.getAttribute('data-id'));
      showToast('Schedule removed.', 'success');
      renderScheduleList();
    });
  }
}

// ---- Report Queue ----

function renderReportQueue() {
  var body  = document.getElementById('report-queue-body');
  var badge = document.getElementById('queue-badge');
  var queue = getReportQueue();

  badge.textContent = queue.length;

  if (queue.length === 0) {
    body.innerHTML = '<p style="font-size:.85rem;color:#94a3b8;text-align:center;padding:.5rem 0;">No reports queued.</p>';
    return;
  }

  var html = '';
  for (var i = 0; i < queue.length; i++) {
    var r    = queue[i];
    var cls  = r.status === 'ready' ? 'badge-green' : 'badge-amber';
    html += '<div class="report-queue-item">';
    html += '<span class="rq-name">' + escHtml(r.name) + '</span>';
    html += '<span class="rq-meta">' + r.format + ' · ' + formatTime(r.queued) + '</span>';
    html += '<span class="badge ' + cls + '">' + r.status + '</span>';
    html += '</div>';
  }
  body.innerHTML = html;
}

// ---- Recent Exports ----

function renderRecentExports() {
  var body    = document.getElementById('recent-exports-body');
  var exports = getRecentExports();

  if (exports.length === 0) {
    body.innerHTML = '<p style="font-size:.85rem;color:#94a3b8;text-align:center;">No recent exports.</p>';
    return;
  }

  var html = '';
  for (var i = 0; i < exports.length; i++) {
    var ex  = exports[i];
    var cls = ex.format === 'CSV' ? 'badge-green' : 'badge-blue';
    html += '<div class="report-queue-item">';
    html += '<span class="rq-name">' + escHtml(ex.name) + '</span>';
    html += '<span class="badge ' + cls + '">' + ex.format + '</span>';
    html += '<span class="rq-meta">' + formatTime(ex.time) + '</span>';
    html += '</div>';
  }
  body.innerHTML = html;
}

function setupClearExports() {
  document.getElementById('clear-exports-btn').addEventListener('click', function() {
    localStorage.setItem('recent_exports', JSON.stringify([]));
    renderRecentExports();
    showToast('Export history cleared.', 'success');
  });
}

// ================================================================
// CHARTS — plain Canvas
// ================================================================

function drawAllCharts() {
  drawBarChart('chart-circulation',        circulationTrendData(),   'Checkouts',      '#6366f1');
  drawLineChart('chart-patron',             patronActivityData(),     'Active Patrons', '#22c55e');
  drawDonutChart('chart-overdue',           overdueData());
  drawAreaChart('chart-collection',         collectionGrowthData(),  'Total Books',    '#3b82f6');
  drawGroupedBarChart('chart-ebook-vs-physical', ebookVsPhysicalData());
}

// ---- Canvas setup ----

function setupCanvas(id, h) {
  h = h || 180;
  var canvas = document.getElementById(id);
  if (!canvas) { return null; }
  var dpr  = window.devicePixelRatio || 1;
  var rect = canvas.parentElement.getBoundingClientRect();
  var w    = rect.width || 300;
  canvas.width  = w * dpr;
  canvas.height = h * dpr;
  canvas.style.width  = w + 'px';
  canvas.style.height = h + 'px';
  var ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w, h);
  return { ctx: ctx, w: w, h: h };
}

function drawRoundRect(ctx, x, y, w, h, r) {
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

function drawGridLines(ctx, pL, pT, cw, ch, max) {
  for (var i = 0; i <= 4; i++) {
    var y = pT + ch - (i / 4) * ch;
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth   = 1;
    ctx.beginPath();
    ctx.moveTo(pL, y);
    ctx.lineTo(pL + cw, y);
    ctx.stroke();
    ctx.fillStyle  = '#94a3b8';
    ctx.font       = '10px system-ui';
    ctx.textAlign  = 'right';
    ctx.fillText(Math.round((max * i) / 4), pL - 4, y + 3);
  }
}

// ---- Bar Chart ----

function drawBarChart(id, data, label, color) {
  var c = setupCanvas(id);
  if (!c) { return; }
  var ctx = c.ctx;
  var w   = c.w;
  var h   = c.h;
  var pL  = 36; var pT = 20; var pR = 10; var pB = 36;
  var cw  = w - pL - pR;
  var ch  = h - pT - pB;
  var max = 1;
  for (var k = 0; k < data.values.length; k++) {
    if (data.values[k] > max) { max = data.values[k]; }
  }
  var bw = cw / data.labels.length;

  drawGridLines(ctx, pL, pT, cw, ch, max);

  for (var i = 0; i < data.values.length; i++) {
    var bh  = (data.values[i] / max) * ch;
    var x   = pL + i * bw + bw * 0.15;
    var y   = pT + ch - bh;
    ctx.fillStyle = color;
    drawRoundRect(ctx, x, y, bw * 0.7, bh, 3);
    ctx.fill();
    ctx.fillStyle  = '#475569';
    ctx.font       = '9px system-ui';
    ctx.textAlign  = 'center';
    ctx.fillText(data.labels[i], pL + i * bw + bw / 2, h - pB + 14);
  }
}

// ---- Line Chart ----

function drawLineChart(id, data, label, color) {
  var c = setupCanvas(id);
  if (!c) { return; }
  var ctx  = c.ctx;
  var w    = c.w;
  var h    = c.h;
  var pL   = 36; var pT = 20; var pR = 10; var pB = 36;
  var cw   = w - pL - pR;
  var ch   = h - pT - pB;
  var max  = 1;
  for (var k = 0; k < data.values.length; k++) {
    if (data.values[k] > max) { max = data.values[k]; }
  }
  var step = cw / (data.labels.length - 1 || 1);

  drawGridLines(ctx, pL, pT, cw, ch, max);

  // Build points
  var pts = [];
  for (var i = 0; i < data.values.length; i++) {
    pts.push({
      x: pL + i * step,
      y: pT + ch - (data.values[i] / max) * ch
    });
  }

  // Line
  ctx.strokeStyle = color;
  ctx.lineWidth   = 2.5;
  ctx.beginPath();
  for (var j = 0; j < pts.length; j++) {
    if (j === 0) { ctx.moveTo(pts[j].x, pts[j].y); }
    else         { ctx.lineTo(pts[j].x, pts[j].y); }
  }
  ctx.stroke();

  // Dots
  for (var d = 0; d < pts.length; d++) {
    ctx.beginPath();
    ctx.arc(pts[d].x, pts[d].y, 3.5, 0, Math.PI * 2);
    ctx.fillStyle   = color;
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth   = 1.5;
    ctx.stroke();
  }

  // Labels
  ctx.fillStyle = '#475569';
  ctx.font      = '9px system-ui';
  ctx.textAlign = 'center';
  for (var l = 0; l < data.labels.length; l++) {
    ctx.fillText(data.labels[l], pL + l * step, h - pB + 14);
  }
}

// ---- Area Chart ----

function drawAreaChart(id, data, label, color) {
  var c = setupCanvas(id);
  if (!c) { return; }
  var ctx  = c.ctx;
  var w    = c.w;
  var h    = c.h;
  var pL   = 42; var pT = 20; var pR = 10; var pB = 36;
  var cw   = w - pL - pR;
  var ch   = h - pT - pB;
  var max  = 1;
  for (var k = 0; k < data.values.length; k++) {
    if (data.values[k] > max) { max = data.values[k]; }
  }
  var step = cw / (data.labels.length - 1 || 1);

  drawGridLines(ctx, pL, pT, cw, ch, max);

  var pts = [];
  for (var i = 0; i < data.values.length; i++) {
    pts.push({
      x: pL + i * step,
      y: pT + ch - (data.values[i] / max) * ch
    });
  }

  // Gradient fill
  var grad = ctx.createLinearGradient(0, pT, 0, pT + ch);
  grad.addColorStop(0, color + '44');
  grad.addColorStop(1, color + '00');
  ctx.beginPath();
  for (var j = 0; j < pts.length; j++) {
    if (j === 0) { ctx.moveTo(pts[j].x, pts[j].y); }
    else         { ctx.lineTo(pts[j].x, pts[j].y); }
  }
  ctx.lineTo(pts[pts.length - 1].x, pT + ch);
  ctx.lineTo(pts[0].x, pT + ch);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Line
  ctx.strokeStyle = color;
  ctx.lineWidth   = 2.5;
  ctx.beginPath();
  for (var l = 0; l < pts.length; l++) {
    if (l === 0) { ctx.moveTo(pts[l].x, pts[l].y); }
    else         { ctx.lineTo(pts[l].x, pts[l].y); }
  }
  ctx.stroke();

  // Labels
  ctx.fillStyle = '#475569';
  ctx.font      = '9px system-ui';
  ctx.textAlign = 'center';
  for (var lb = 0; lb < data.labels.length; lb++) {
    ctx.fillText(data.labels[lb], pL + lb * step, h - pB + 14);
  }
}

// ---- Donut Chart ----

function drawDonutChart(id, data) {
  var c = setupCanvas(id, 160);
  if (!c) { return; }
  var ctx    = c.ctx;
  var w      = c.w;
  var h      = c.h;
  var cx     = w / 2;
  var cy     = h / 2;
  var outerR = Math.min(w, h) / 2 - 8;
  var innerR = outerR * 0.55;
  var total  = 0;
  for (var k = 0; k < data.values.length; k++) {
    total += data.values[k];
  }
  if (total === 0) { total = 1; }
  var angle  = -Math.PI / 2;

  for (var i = 0; i < data.values.length; i++) {
    var sweep = (data.values[i] / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, outerR, angle, angle + sweep);
    ctx.closePath();
    ctx.fillStyle = data.colors[i];
    ctx.fill();
    angle += sweep;
  }

  // Hole
  ctx.beginPath();
  ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
  ctx.fillStyle = '#fff';
  ctx.fill();

  // Centre number
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.font      = 'bold 20px system-ui';
  ctx.fillText(total, cx, cy + 4);
  ctx.font      = '10px system-ui';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('total', cx, cy + 17);

  // Legend
  var legend = document.getElementById('overdue-legend');
  if (legend) {
    var html = '';
    for (var j = 0; j < data.labels.length; j++) {
      html += '<div class="donut-legend-item">';
      html += '<div class="donut-legend-dot" style="background:' + data.colors[j] + ';"></div>';
      html += '<span>' + data.labels[j] + ' <strong>' + data.values[j] + '</strong></span>';
      html += '</div>';
    }
    legend.innerHTML = html;
  }
}

// ---- Grouped Bar Chart ----

function drawGroupedBarChart(id, data) {
  var c = setupCanvas(id);
  if (!c) { return; }
  var ctx  = c.ctx;
  var w    = c.w;
  var h    = c.h;
  var pL   = 36; var pT = 20; var pR = 10; var pB = 36;
  var cw   = w - pL - pR;
  var ch   = h - pT - pB;
  var max  = 1;
  for (var g = 0; g < data.groups.length; g++) {
    for (var v = 0; v < data.groups[g].values.length; v++) {
      if (data.groups[g].values[v] > max) { max = data.groups[g].values[v]; }
    }
  }
  var gw      = cw / data.labels.length;
  var nSeries = data.groups.length;

  drawGridLines(ctx, pL, pT, cw, ch, max);

  for (var i = 0; i < data.labels.length; i++) {
    var groupX = pL + i * gw;
    var bw     = gw / (nSeries + 1);
    for (var s = 0; s < data.groups.length; s++) {
      var val = data.groups[s].values[i];
      var bh  = (val / max) * ch;
      var x   = groupX + (s + 0.5) * bw;
      var y   = pT + ch - bh;
      ctx.fillStyle = data.groups[s].color;
      drawRoundRect(ctx, x, y, bw * 0.85, bh, 3);
      ctx.fill();
    }
    ctx.fillStyle = '#475569';
    ctx.font      = '9px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText(data.labels[i], groupX + gw / 2, h - pB + 14);
  }

  // Legend
  for (var l = 0; l < data.groups.length; l++) {
    var lx = pL + 4 + l * 70;
    ctx.fillStyle = data.groups[l].color;
    ctx.fillRect(lx, 4, 10, 10);
    ctx.fillStyle = '#475569';
    ctx.font      = '9px system-ui';
    ctx.textAlign = 'left';
    ctx.fillText(data.groups[l].label, lx + 13, 13);
  }
}

// ================================================================
// DATA
// ================================================================

function circulationTrendData() {
  var labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  var values = [];
  for (var i = 0; i < labels.length; i++) {
    values.push(Math.floor(Math.random() * 25) + 5);
  }
  return { labels: labels, values: values };
}

function patronActivityData() {
  var labels = ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8'];
  var values = [];
  for (var i = 0; i < labels.length; i++) {
    values.push(20 + i * 3 + Math.floor(Math.random() * 8));
  }
  return { labels: labels, values: values };
}

function overdueData() {
  var logs     = getCirculationLogs();
  var overdue  = 0;
  var active   = 0;
  var returned = 0;
  for (var i = 0; i < logs.length; i++) {
    if (logs[i].status === 'overdue')  { overdue++; }
    if (logs[i].status === 'active')   { active++; }
    if (logs[i].status === 'returned') { returned++; }
  }
  if (overdue  === 0) { overdue  = 4; }
  if (active   === 0) { active   = 12; }
  if (returned === 0) { returned = 8; }
  return {
    labels: ['Overdue', 'Active', 'Returned'],
    values: [overdue, active, returned],
    colors: ['#ef4444', '#22c55e', '#94a3b8']
  };
}

function collectionGrowthData() {
  var labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'];
  var values = [];
  var v      = 1100;
  for (var i = 0; i < labels.length; i++) {
    v += Math.floor(Math.random() * 30) + 5;
    values.push(v);
  }
  return { labels: labels, values: values };
}

function ebookVsPhysicalData() {
  var labels   = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
  var eValues  = [];
  var phValues = [];
  for (var i = 0; i < labels.length; i++) {
    eValues.push(Math.floor(Math.random() * 60) + 20);
    phValues.push(Math.floor(Math.random() * 90) + 30);
  }
  return {
    labels: labels,
    groups: [
      { label: 'E-Books',  color: '#6366f1', values: eValues  },
      { label: 'Physical', color: '#22c55e', values: phValues }
    ]
  };
}

// ---- Popular Books ----

function renderPopularBooks() {
  var list  = document.getElementById('popular-books-list');
  var books = [
    { title: 'Atomic Habits',        checkouts: 142 },
    { title: 'Sapiens',              checkouts: 128 },
    { title: 'The Midnight Library', checkouts: 115 },
    { title: 'The Alchemist',        checkouts:  98 },
    { title: 'Educated',             checkouts:  87 },
    { title: 'The Great Gatsby',     checkouts:  81 },
    { title: 'Dune',                 checkouts:  74 }
  ];
  var topCount = books[0].checkouts;
  var html     = '';

  for (var i = 0; i < books.length; i++) {
    var pct = Math.round((books[i].checkouts / topCount) * 100);
    html += '<li>';
    html += '<div style="display:flex;align-items:center;justify-content:space-between;gap:.5rem;">';
    html += '<span>' + books[i].title + '</span>';
    html += '<span style="font-weight:700;color:#6366f1;white-space:nowrap;">' + books[i].checkouts + '</span>';
    html += '</div>';
    html += '<div class="progress-wrap" style="margin-top:.3rem;">';
    html += '<div class="progress-bar" style="width:' + pct + '%;"></div>';
    html += '</div></li>';
  }

  list.innerHTML = html;
}

// ================================================================
// CSV EXPORT
// ================================================================

function buildCirculationCSV() {
  var rows = [['Loan ID', 'Patron', 'Book', 'Action', 'Issued', 'Due', 'Status']];
  var logs = getCirculationLogs();
  for (var i = 0; i < logs.length; i++) {
    var l = logs[i];
    rows.push([l.id, l.patron, l.book, l.action, l.issued, l.due, l.status]);
  }
  return rows;
}

function buildReportCSV(type) {
  var data = getReportData(type);
  if (data.length === 0) { return []; }
  var headers = Object.keys(data[0]);
  var rows    = [headers];
  for (var i = 0; i < data.length; i++) {
    var row = [];
    for (var j = 0; j < headers.length; j++) {
      row.push(data[i][headers[j]]);
    }
    rows.push(row);
  }
  return rows;
}

function getReportData(type) {
  var logs;
  if (type === 'circulation') {
    logs = getCirculationLogs();
    var out = [];
    for (var i = 0; i < logs.length; i++) {
      out.push({ ID: logs[i].id, Patron: logs[i].patron, Book: logs[i].book, Action: logs[i].action, Issued: logs[i].issued, Due: logs[i].due, Status: logs[i].status });
    }
    return out;
  }
  if (type === 'patron') {
    var patrons = getPatrons();
    var out2 = [];
    for (var p = 0; p < patrons.length; p++) {
      out2.push({ ID: patrons[p].id, Name: patrons[p].name, Email: patrons[p].email, Active: patrons[p].active ? 'Yes' : 'No' });
    }
    return out2;
  }
  if (type === 'overdue') {
    logs = getCirculationLogs();
    var out3 = [];
    for (var o = 0; o < logs.length; o++) {
      if (logs[o].status === 'overdue') {
        out3.push({ ID: logs[o].id, Patron: logs[o].patron, Book: logs[o].book, Due: logs[o].due });
      }
    }
    return out3;
  }
  if (type === 'collection' || type === 'ebook') {
    var books = getEbooks();
    var out4  = [];
    for (var b = 0; b < books.length; b++) {
      out4.push({ ID: books[b].id, Title: books[b].title, Author: books[b].author, Genre: books[b].genre, Status: books[b].status, Downloads: books[b].downloads });
    }
    return out4;
  }
  if (type === 'holds') {
    var holds = getHolds();
    var out5  = [];
    for (var h = 0; h < holds.length; h++) {
      out5.push({ ID: holds[h].id, Patron: holds[h].patron, Title: holds[h].title, Branch: holds[h].branch, Placed: holds[h].placed, Expires: holds[h].expires, Status: holds[h].status });
    }
    return out5;
  }
  return [];
}

function exportCSV(rows, filename) {
  if (!rows || rows.length === 0) { return; }
  var lines = [];
  for (var i = 0; i < rows.length; i++) {
    var cells = [];
    for (var j = 0; j < rows[i].length; j++) {
      var val = rows[i][j];
      if (val === undefined || val === null) { val = ''; }
      cells.push('"' + String(val).replace(/"/g, '""') + '"');
    }
    lines.push(cells.join(','));
  }
  var csv  = lines.join('\n');
  var blob = new Blob([csv], { type: 'text/csv' });
  var url  = URL.createObjectURL(blob);
  var a    = document.createElement('a');
  a.href     = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// ---- Helpers ----

function getReportLabel(key) {
  if (key === 'circulation') { return 'Circulation Summary'; }
  if (key === 'patron')      { return 'Patron Activity'; }
  if (key === 'overdue')     { return 'Overdue Analysis'; }
  if (key === 'collection')  { return 'Collection Inventory'; }
  if (key === 'ebook')       { return 'E-Book Usage'; }
  if (key === 'holds')       { return 'Holds Report'; }
  return key;
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
