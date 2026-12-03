// Admin Circulation Desk logic (Member 4)

var circSearchText  = '';
var circStatusFilter = 'all';

document.addEventListener('DOMContentLoaded', function() {
  renderSidebar('circulation');
  setupScanBar();
  setupCheckoutForm();
  setupReturnForm();
  setupRenewForm();
  setupCircFilters();
  renderCircLogs();

  // scroll to section from URL hash
  var hash = window.location.hash.replace('#', '');
  var section = document.getElementById(hash);
  if (section) {
    section.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
});

// ---- Scan Bar ----

function setupScanBar() {
  var input  = document.getElementById('barcode-input');
  var scanBtn = document.getElementById('scan-btn');

  scanBtn.addEventListener('click', function() {
    var val = input.value.trim();
    if (!val) {
      showToast('Enter a barcode or ISBN first.', 'warning');
      return;
    }
    document.getElementById('co-book').value = val;
    document.getElementById('checkout').scrollIntoView({ behavior: 'smooth', block: 'center' });
    showToast('Barcode loaded into checkout form.', 'success');
    input.value = '';
  });

  input.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') {
      scanBtn.click();
    }
  });
}

// ---- Checkout Form ----

function setupCheckoutForm() {
  var form = document.getElementById('checkout-form');
  document.getElementById('co-due').value = daysFromNow(14);

  form.addEventListener('submit', function(e) {
    e.preventDefault();

    var patron = document.getElementById('co-patron').value.trim();
    var book   = document.getElementById('co-book').value.trim();
    var due    = document.getElementById('co-due').value;

    if (!patron || !book || !due) {
      showToast('All fields are required.', 'warning');
      return;
    }

    addCirculationLog({
      patron: patron,
      book:   book,
      action: 'Checkout',
      issued: today(),
      due:    due,
      status: 'active'
    });

    showToast('"' + book + '" checked out to ' + patron + '. Due ' + formatDate(due) + '.', 'success');
    form.reset();
    document.getElementById('co-due').value = daysFromNow(14);
    renderCircLogs();
  });
}

// ---- Return Form ----

function setupReturnForm() {
  var form = document.getElementById('return-form');

  form.addEventListener('submit', function(e) {
    e.preventDefault();

    var book      = document.getElementById('ret-book').value.trim();
    var condition = document.getElementById('ret-condition').value;
    var notes     = document.getElementById('ret-notes').value.trim();

    if (!book) {
      showToast('Book barcode is required.', 'warning');
      return;
    }

    // find an active/overdue loan for this book
    var logs     = getCirculationLogs();
    var existing = null;
    for (var i = 0; i < logs.length; i++) {
      if (logs[i].book.toLowerCase() === book.toLowerCase() &&
          (logs[i].status === 'active' || logs[i].status === 'overdue')) {
        existing = logs[i];
        break;
      }
    }

    if (existing) {
      updateCirculationLog(existing.id, {
        status:     'returned',
        returnedAt: new Date().toISOString(),
        condition:  condition,
        notes:      notes
      });
      showToast('"' + book + '" returned. Condition: ' + condition + '.', 'success');
    } else {
      addCirculationLog({
        patron:    'Walk-in',
        book:      book,
        action:    'Return',
        issued:    '',
        due:       '',
        status:    'returned',
        condition: condition,
        notes:     notes
      });
      showToast('Return recorded for "' + book + '".', 'success');
    }

    logActivity('↩️', 'Return: "' + book + '" — Condition: ' + condition);
    form.reset();
    renderCircLogs();
  });
}

// ---- Renew Form ----

function setupRenewForm() {
  var form = document.getElementById('renew-form');

  form.addEventListener('submit', function(e) {
    e.preventDefault();

    var patron  = document.getElementById('ren-patron').value.trim();
    var book    = document.getElementById('ren-book').value.trim();
    var extDays = parseInt(document.getElementById('ren-extend').value, 10);

    if (!patron || !book) {
      showToast('Patron and book are required.', 'warning');
      return;
    }

    var logs     = getCirculationLogs();
    var existing = null;
    for (var i = 0; i < logs.length; i++) {
      var l = logs[i];
      if (l.book.toLowerCase() === book.toLowerCase() &&
          l.patron.toLowerCase().indexOf(patron.toLowerCase()) !== -1 &&
          (l.status === 'active' || l.status === 'overdue')) {
        existing = l;
        break;
      }
    }

    if (existing) {
      var newDue = new Date(existing.due || new Date());
      newDue.setDate(newDue.getDate() + extDays);
      var newDueStr = newDue.toISOString().split('T')[0];
      updateCirculationLog(existing.id, {
        status:    'renewed',
        due:       newDueStr,
        renewedAt: new Date().toISOString()
      });
      showToast('Renewed for ' + extDays + ' days. New due: ' + formatDate(newDueStr) + '.', 'success');
      logActivity('🔄', 'Renew: "' + book + '" for ' + patron + ' — ' + extDays + ' days');
    } else {
      addCirculationLog({
        patron: patron,
        book:   book,
        action: 'Renew',
        issued: today(),
        due:    daysFromNow(extDays),
        status: 'renewed'
      });
      showToast('Renewal recorded for "' + book + '".', 'success');
    }

    form.reset();
    renderCircLogs();
  });
}

// ---- Filters ----

function setupCircFilters() {
  document.getElementById('circ-search').addEventListener('input', function(e) {
    circSearchText = e.target.value.toLowerCase();
    renderCircLogs();
  });

  document.getElementById('circ-status-filter').addEventListener('change', function(e) {
    circStatusFilter = e.target.value;
    renderCircLogs();
  });
}

// ---- Circulation Logs Table ----

function renderCircLogs() {
  var tbody = document.getElementById('circ-logs-body');
  var logs  = getCirculationLogs();
  var filtered = [];

  for (var i = 0; i < logs.length; i++) {
    var l = logs[i];

    if (circStatusFilter !== 'all' && l.status !== circStatusFilter) {
      continue;
    }

    if (circSearchText) {
      var haystack = (l.patron + ' ' + l.book + ' ' + l.id).toLowerCase();
      if (haystack.indexOf(circSearchText) === -1) {
        continue;
      }
    }

    filtered.push(l);
  }

  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:#94a3b8;padding:2rem;">No records found.</td></tr>';
    return;
  }

  var html = '';
  for (var j = 0; j < filtered.length; j++) {
    var row     = filtered[j];
    var badge   = getStatusBadge(row.status);
    var actions = '';

    if (row.status === 'active' || row.status === 'overdue') {
      actions += '<button class="btn btn-ghost btn-xs remind-btn" data-id="' + row.id + '" data-patron="' + escHtml(row.patron) + '">📧 Remind</button> ';
      actions += '<button class="btn btn-warning btn-xs overdue-btn" data-id="' + row.id + '">⚠️ Overdue</button>';
    } else {
      actions = '<span style="color:#94a3b8;font-size:.78rem;">—</span>';
    }

    html += '<tr>';
    html += '<td><code style="font-size:.78rem;color:#475569;">' + row.id + '</code></td>';
    html += '<td>' + escHtml(row.patron) + '</td>';
    html += '<td>' + escHtml(row.book) + '</td>';
    html += '<td>' + (row.issued ? formatDate(row.issued) : '—') + '</td>';
    html += '<td>' + (row.due    ? formatDate(row.due)    : '—') + '</td>';
    html += '<td><span class="badge ' + badge + '">' + row.status + '</span></td>';
    html += '<td><div style="display:flex;gap:.4rem;">' + actions + '</div></td>';
    html += '</tr>';
  }

  tbody.innerHTML = html;

  // Remind buttons
  var remindBtns = tbody.querySelectorAll('.remind-btn');
  for (var r = 0; r < remindBtns.length; r++) {
    remindBtns[r].addEventListener('click', function() {
      var patron = this.getAttribute('data-patron');
      showToast('Reminder sent to ' + patron + '.', 'success');
      logActivity('📧', 'Reminder sent to ' + patron);
    });
  }

  // Overdue buttons
  var overdueBtns = tbody.querySelectorAll('.overdue-btn');
  for (var o = 0; o < overdueBtns.length; o++) {
    overdueBtns[o].addEventListener('click', function() {
      updateCirculationLog(this.getAttribute('data-id'), { status: 'overdue' });
      showToast('Marked as overdue.', 'warning');
      renderCircLogs();
    });
  }
}

// ---- Helpers ----

function getStatusBadge(status) {
  if (status === 'active')   { return 'badge-green'; }
  if (status === 'overdue')  { return 'badge-red'; }
  if (status === 'renewed')  { return 'badge-blue'; }
  return 'badge-gray';
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
