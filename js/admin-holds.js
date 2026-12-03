// Admin Holds Management logic (Member 4)

var holdsTab    = 'all';
var holdsSearch = '';
var holdsBranch = 'all';
var holdsSort   = 'date-asc';
var selectedIds = [];

document.addEventListener('DOMContentLoaded', function() {
  renderSidebar('holds');
  renderHoldsKPIs();
  renderHoldsTable();
  setupTabs();
  setupHoldsToolbar();
  setupBulkButtons();
  setupSelectAll();
});

// ---- KPI Cards ----

function renderHoldsKPIs() {
  var holds   = getHolds();
  var pending = 0;
  var ready   = 0;
  var expired = 0;
  var waitSum = 0;
  var waitCount = 0;

  for (var i = 0; i < holds.length; i++) {
    var h = holds[i];
    if (h.status === 'pending')  { pending++; }
    if (h.status === 'ready')    { ready++; }
    if (h.status === 'expired')  { expired++; }
    if (h.status === 'pending' && h.placed) {
      waitSum += Math.floor((Date.now() - new Date(h.placed)) / 86400000);
      waitCount++;
    }
  }

  document.getElementById('kpi-active-holds').textContent = pending;
  document.getElementById('kpi-pickup').textContent       = ready;
  document.getElementById('kpi-expired').textContent      = expired;
  document.getElementById('kpi-wait').textContent         = waitCount > 0 ? Math.round(waitSum / waitCount) + 'd' : '0d';
}

// ---- Tabs ----

function setupTabs() {
  var tabBar = document.getElementById('holds-tabs');
  tabBar.addEventListener('click', function(e) {
    var btn = e.target;
    if (!btn.classList.contains('tab-btn')) { return; }

    var allBtns = tabBar.querySelectorAll('.tab-btn');
    for (var i = 0; i < allBtns.length; i++) {
      allBtns[i].classList.remove('active');
    }
    btn.classList.add('active');

    holdsTab    = btn.getAttribute('data-tab');
    selectedIds = [];
    updateBulkBar();
    renderHoldsTable();
  });
}

// ---- Toolbar ----

function setupHoldsToolbar() {
  document.getElementById('holds-search').addEventListener('input', function(e) {
    holdsSearch = e.target.value.toLowerCase();
    renderHoldsTable();
  });

  document.getElementById('holds-branch').addEventListener('change', function(e) {
    holdsBranch = e.target.value;
    renderHoldsTable();
  });

  document.getElementById('holds-sort').addEventListener('change', function(e) {
    holdsSort = e.target.value;
    renderHoldsTable();
  });
}

// ---- Bulk Buttons ----

function setupBulkButtons() {
  document.getElementById('bulk-notify-btn').addEventListener('click', function() {
    if (selectedIds.length === 0) { return; }
    for (var i = 0; i < selectedIds.length; i++) {
      updateHold(selectedIds[i], { status: 'notified' });
    }
    showToast(selectedIds.length + ' patron(s) notified for pickup.', 'success');
    logActivity('📧', 'Bulk notify: ' + selectedIds.length + ' holds');
    selectedIds = [];
    updateBulkBar();
    renderHoldsKPIs();
    renderHoldsTable();
  });

  document.getElementById('bulk-cancel-btn').addEventListener('click', function() {
    if (selectedIds.length === 0) { return; }
    if (!confirm('Cancel ' + selectedIds.length + ' selected hold(s)?')) { return; }
    removeHolds(selectedIds);
    showToast(selectedIds.length + ' hold(s) cancelled.', 'warning');
    logActivity('✕', 'Bulk cancel: ' + selectedIds.length + ' holds');
    selectedIds = [];
    updateBulkBar();
    renderHoldsKPIs();
    renderHoldsTable();
  });

  document.getElementById('bulk-clear-btn').addEventListener('click', function() {
    selectedIds = [];
    updateBulkBar();
    var checkboxes = document.querySelectorAll('.hold-row-cb');
    for (var i = 0; i < checkboxes.length; i++) {
      checkboxes[i].checked = false;
    }
    document.getElementById('select-all-holds').checked = false;
  });
}

// ---- Select All ----

function setupSelectAll() {
  document.getElementById('select-all-holds').addEventListener('change', function(e) {
    var rows = getFilteredHolds();
    selectedIds = [];
    if (e.target.checked) {
      for (var i = 0; i < rows.length; i++) {
        selectedIds.push(rows[i].id);
      }
    }
    var checkboxes = document.querySelectorAll('.hold-row-cb');
    for (var j = 0; j < checkboxes.length; j++) {
      checkboxes[j].checked = e.target.checked;
    }
    updateBulkBar();
  });
}

function updateBulkBar() {
  var bar = document.getElementById('holds-bulk-bar');
  if (selectedIds.length > 0) {
    bar.classList.add('visible');
    document.getElementById('bulk-count-label').textContent = selectedIds.length + ' selected';
  } else {
    bar.classList.remove('visible');
  }
}

// ---- Filtered Holds ----

function getFilteredHolds() {
  var holds    = getHolds();
  var filtered = [];

  for (var i = 0; i < holds.length; i++) {
    var h = holds[i];

    if (holdsTab !== 'all' && h.status !== holdsTab) { continue; }
    if (holdsBranch !== 'all' && h.branch !== holdsBranch) { continue; }

    if (holdsSearch) {
      var haystack = (h.patron + ' ' + h.title + ' ' + h.id).toLowerCase();
      if (haystack.indexOf(holdsSearch) === -1) { continue; }
    }

    filtered.push(h);
  }

  // Sort
  filtered.sort(function(a, b) {
    if (holdsSort === 'date-asc')  { return new Date(a.placed) - new Date(b.placed); }
    if (holdsSort === 'date-desc') { return new Date(b.placed) - new Date(a.placed); }
    if (holdsSort === 'patron')    { return a.patron.localeCompare(b.patron); }
    if (holdsSort === 'title')     { return a.title.localeCompare(b.title); }
    return 0;
  });

  return filtered;
}

// ---- Holds Table ----

function renderHoldsTable() {
  var tbody  = document.getElementById('holds-table-body');
  var badge  = document.getElementById('holds-table-count');
  var countL = document.getElementById('holds-count-label');
  var holds  = getFilteredHolds();

  badge.textContent  = holds.length + ' holds';
  countL.textContent = holds.length + ' result' + (holds.length !== 1 ? 's' : '');

  if (holds.length === 0) {
    tbody.innerHTML = '<tr><td colspan="9" style="text-align:center;color:#94a3b8;padding:2rem;">No holds found.</td></tr>';
    return;
  }

  var html = '';
  for (var i = 0; i < holds.length; i++) {
    var h        = holds[i];
    var checked  = selectedIds.indexOf(h.id) !== -1 ? 'checked' : '';
    var badge2   = getHoldBadge(h.status);
    var actions  = '';

    if (h.status === 'pending') {
      actions += '<button class="btn btn-primary btn-xs notify-btn" data-id="' + h.id + '">📧 Notify</button> ';
    }
    if (h.status === 'ready') {
      actions += '<button class="btn btn-success btn-xs checkout-hold-btn" data-id="' + h.id + '">✓ Checkout</button> ';
    }
    if (h.status === 'pending' || h.status === 'ready' || h.status === 'notified') {
      actions += '<button class="btn btn-danger btn-xs cancel-hold-btn" data-id="' + h.id + '">✕ Cancel</button>';
    }
    if (h.status === 'expired' || h.status === 'cancelled') {
      actions += '<button class="btn btn-ghost btn-xs delete-hold-btn" data-id="' + h.id + '">🗑 Delete</button>';
    }

    html += '<tr>';
    html += '<td><input type="checkbox" class="hold-row-cb" data-id="' + h.id + '" ' + checked + ' /></td>';
    html += '<td><code style="font-size:.78rem;color:#475569;">' + h.id + '</code></td>';
    html += '<td>' + escHtml(h.patron) + '</td>';
    html += '<td>' + escHtml(h.title) + '</td>';
    html += '<td><span class="badge badge-gray">' + getBranchLabel(h.branch) + '</span></td>';
    html += '<td>' + formatDate(h.placed) + '</td>';
    html += '<td>' + formatDate(h.expires) + '</td>';
    html += '<td><span class="badge ' + badge2 + '">' + h.status + '</span></td>';
    html += '<td><div style="display:flex;gap:.35rem;flex-wrap:wrap;">' + actions + '</div></td>';
    html += '</tr>';
  }

  tbody.innerHTML = html;

  // Row checkboxes
  var checkboxes = tbody.querySelectorAll('.hold-row-cb');
  for (var c = 0; c < checkboxes.length; c++) {
    checkboxes[c].addEventListener('change', function(e) {
      var id = this.getAttribute('data-id');
      if (e.target.checked) {
        if (selectedIds.indexOf(id) === -1) { selectedIds.push(id); }
      } else {
        var idx = selectedIds.indexOf(id);
        if (idx !== -1) { selectedIds.splice(idx, 1); }
      }
      updateBulkBar();
      var allRows  = getFilteredHolds();
      var allCheck = allRows.length > 0 && selectedIds.length === allRows.length;
      document.getElementById('select-all-holds').checked = allCheck;
    });
  }

  // Notify single
  var notifyBtns = tbody.querySelectorAll('.notify-btn');
  for (var n = 0; n < notifyBtns.length; n++) {
    notifyBtns[n].addEventListener('click', function() {
      updateHold(this.getAttribute('data-id'), { status: 'notified' });
      showToast('Patron notified for pickup.', 'success');
      renderHoldsKPIs();
      renderHoldsTable();
    });
  }

  // Checkout hold
  var checkoutBtns = tbody.querySelectorAll('.checkout-hold-btn');
  for (var ch = 0; ch < checkoutBtns.length; ch++) {
    checkoutBtns[ch].addEventListener('click', function() {
      var id   = this.getAttribute('data-id');
      var hold = null;
      var all  = getHolds();
      for (var i = 0; i < all.length; i++) {
        if (all[i].id === id) { hold = all[i]; break; }
      }
      if (!hold) { return; }
      addCirculationLog({
        patron: hold.patron,
        book:   hold.title,
        action: 'Checkout',
        issued: today(),
        due:    daysFromNow(14),
        status: 'active'
      });
      removeHolds([hold.id]);
      showToast('"' + hold.title + '" checked out for ' + hold.patron + '.', 'success');
      renderHoldsKPIs();
      renderHoldsTable();
    });
  }

  // Cancel single
  var cancelBtns = tbody.querySelectorAll('.cancel-hold-btn');
  for (var ca = 0; ca < cancelBtns.length; ca++) {
    cancelBtns[ca].addEventListener('click', function() {
      updateHold(this.getAttribute('data-id'), { status: 'cancelled' });
      showToast('Hold cancelled.', 'warning');
      renderHoldsKPIs();
      renderHoldsTable();
    });
  }

  // Delete
  var deleteBtns = tbody.querySelectorAll('.delete-hold-btn');
  for (var d = 0; d < deleteBtns.length; d++) {
    deleteBtns[d].addEventListener('click', function() {
      removeHolds([this.getAttribute('data-id')]);
      showToast('Hold deleted.', 'success');
      renderHoldsKPIs();
      renderHoldsTable();
    });
  }
}

// ---- Helpers ----

function getHoldBadge(status) {
  if (status === 'pending')   { return 'badge-amber'; }
  if (status === 'ready')     { return 'badge-green'; }
  if (status === 'notified')  { return 'badge-blue'; }
  if (status === 'expired')   { return 'badge-red'; }
  return 'badge-gray';
}

function getBranchLabel(branch) {
  if (branch === 'main')    { return 'Main'; }
  if (branch === 'north')   { return 'North'; }
  if (branch === 'south')   { return 'South'; }
  if (branch === 'digital') { return 'Digital'; }
  return branch;
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
