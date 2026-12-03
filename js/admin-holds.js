// Admin Holds Management logic (Member 4)
'use strict';

let holdsFilter = { tab: 'all', search: '', branch: 'all', sort: 'date-asc' };
let selectedHolds = new Set();

document.addEventListener('DOMContentLoaded', () => {
  renderSidebar('holds');
  renderKPIs();
  renderHoldsTable();
  initTabs();
  initToolbar();
  initBulkActions();
  initSelectAll();
});

/* ── KPIs ─────────────────────────────────────────────────────────── */
function renderKPIs() {
  const holds = getHolds();
  document.getElementById('kpi-active-holds').textContent = holds.filter(h => h.status === 'pending').length;
  document.getElementById('kpi-pickup').textContent       = holds.filter(h => h.status === 'ready').length;
  document.getElementById('kpi-expired').textContent      = holds.filter(h => h.status === 'expired').length;

  // Average wait in days
  const pending = holds.filter(h => h.status === 'pending' && h.placed);
  if (pending.length) {
    const avg = pending.reduce((acc, h) => acc + Math.floor((Date.now() - new Date(h.placed)) / 86400000), 0) / pending.length;
    document.getElementById('kpi-wait').textContent = Math.round(avg) + 'd';
  } else {
    document.getElementById('kpi-wait').textContent = '0d';
  }
}

/* ── Tab Bar ──────────────────────────────────────────────────────── */
function initTabs() {
  document.getElementById('holds-tabs').addEventListener('click', e => {
    const btn = e.target.closest('.tab-btn');
    if (!btn) return;
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    holdsFilter.tab = btn.dataset.tab;
    selectedHolds.clear();
    updateBulkBar();
    renderHoldsTable();
  });
}

/* ── Toolbar ──────────────────────────────────────────────────────── */
function initToolbar() {
  document.getElementById('holds-search').addEventListener('input', e => {
    holdsFilter.search = e.target.value.toLowerCase();
    renderHoldsTable();
  });
  document.getElementById('holds-branch').addEventListener('change', e => {
    holdsFilter.branch = e.target.value;
    renderHoldsTable();
  });
  document.getElementById('holds-sort').addEventListener('change', e => {
    holdsFilter.sort = e.target.value;
    renderHoldsTable();
  });
}

/* ── Bulk Actions ─────────────────────────────────────────────────── */
function initBulkActions() {
  document.getElementById('bulk-notify-btn').addEventListener('click', () => {
    if (!selectedHolds.size) return;
    selectedHolds.forEach(id => updateHold(id, { status: 'notified' }));
    showToast(`${selectedHolds.size} patron(s) notified for pickup.`, 'success');
    logActivity({ icon: '📧', text: `Bulk notify: ${selectedHolds.size} holds`, color: 'blue' });
    selectedHolds.clear();
    updateBulkBar();
    renderKPIs();
    renderHoldsTable();
  });

  document.getElementById('bulk-cancel-btn').addEventListener('click', () => {
    if (!selectedHolds.size) return;
    if (!confirm(`Cancel ${selectedHolds.size} selected hold(s)?`)) return;
    removeHolds([...selectedHolds]);
    showToast(`${selectedHolds.size} hold(s) cancelled.`, 'warning');
    logActivity({ icon: '✕', text: `Bulk cancel: ${selectedHolds.size} holds`, color: 'red' });
    selectedHolds.clear();
    updateBulkBar();
    renderKPIs();
    renderHoldsTable();
  });

  document.getElementById('bulk-clear-btn').addEventListener('click', () => {
    selectedHolds.clear();
    updateBulkBar();
    document.querySelectorAll('.hold-row-cb').forEach(cb => cb.checked = false);
    document.getElementById('select-all-holds').checked = false;
  });
}

function initSelectAll() {
  document.getElementById('select-all-holds').addEventListener('change', e => {
    const rows = getFilteredHolds();
    rows.forEach(h => e.target.checked ? selectedHolds.add(h.id) : selectedHolds.delete(h.id));
    document.querySelectorAll('.hold-row-cb').forEach(cb => cb.checked = e.target.checked);
    updateBulkBar();
  });
}

function updateBulkBar() {
  const bar = document.getElementById('holds-bulk-bar');
  if (selectedHolds.size > 0) {
    bar.classList.add('visible');
    document.getElementById('bulk-count-label').textContent = `${selectedHolds.size} selected`;
  } else {
    bar.classList.remove('visible');
  }
}

/* ── Filtered Holds ───────────────────────────────────────────────── */
function getFilteredHolds() {
  let holds = getHolds();

  if (holdsFilter.tab !== 'all') holds = holds.filter(h => h.status === holdsFilter.tab);
  if (holdsFilter.branch !== 'all') holds = holds.filter(h => h.branch === holdsFilter.branch);
  if (holdsFilter.search) {
    holds = holds.filter(h =>
      h.patron.toLowerCase().includes(holdsFilter.search) ||
      h.title.toLowerCase().includes(holdsFilter.search) ||
      h.id.toLowerCase().includes(holdsFilter.search)
    );
  }

  // Sort
  holds = [...holds].sort((a, b) => {
    switch (holdsFilter.sort) {
      case 'date-asc':  return new Date(a.placed) - new Date(b.placed);
      case 'date-desc': return new Date(b.placed) - new Date(a.placed);
      case 'patron':    return a.patron.localeCompare(b.patron);
      case 'title':     return a.title.localeCompare(b.title);
      default:          return 0;
    }
  });

  return holds;
}

/* ── Table Render ─────────────────────────────────────────────────── */
function renderHoldsTable() {
  const tbody  = document.getElementById('holds-table-body');
  const badge  = document.getElementById('holds-table-count');
  const countL = document.getElementById('holds-count-label');
  const holds  = getFilteredHolds();

  badge.textContent  = `${holds.length} holds`;
  countL.textContent = `${holds.length} result${holds.length !== 1 ? 's' : ''}`;

  if (!holds.length) {
    tbody.innerHTML = `<tr><td colspan="9" style="text-align:center;color:var(--text-3);padding:2rem;">No holds found.</td></tr>`;
    return;
  }

  tbody.innerHTML = holds.map(h => `
    <tr>
      <td><input type="checkbox" class="hold-row-cb" data-id="${h.id}" ${selectedHolds.has(h.id) ? 'checked' : ''} /></td>
      <td><code style="font-size:.78rem;color:var(--text-2);">${h.id}</code></td>
      <td>${escHtml(h.patron)}</td>
      <td>${escHtml(h.title)}</td>
      <td><span class="badge badge-gray">${branchLabel(h.branch)}</span></td>
      <td>${formatDate(h.placed)}</td>
      <td>${formatDate(h.expires)}</td>
      <td><span class="badge ${holdStatusBadge(h.status)}">${h.status}</span></td>
      <td>
        <div style="display:flex;gap:.35rem;flex-wrap:wrap;">
          ${h.status === 'pending' ? `<button class="btn btn-primary btn-xs notify-btn" data-id="${h.id}">📧 Notify</button>` : ''}
          ${h.status === 'ready'   ? `<button class="btn btn-success btn-xs checkout-hold-btn" data-id="${h.id}">✓ Checkout</button>` : ''}
          ${['pending','ready','notified'].includes(h.status) ? `<button class="btn btn-danger btn-xs cancel-hold-btn" data-id="${h.id}">✕ Cancel</button>` : ''}
          ${h.status === 'expired' || h.status === 'cancelled' ? `<button class="btn btn-ghost btn-xs delete-hold-btn" data-id="${h.id}">🗑 Delete</button>` : ''}
        </div>
      </td>
    </tr>`).join('');

  // Row checkbox sync
  tbody.querySelectorAll('.hold-row-cb').forEach(cb => {
    cb.addEventListener('change', e => {
      const id = cb.dataset.id;
      e.target.checked ? selectedHolds.add(id) : selectedHolds.delete(id);
      updateBulkBar();
      document.getElementById('select-all-holds').checked = getFilteredHolds().every(h => selectedHolds.has(h.id));
    });
  });

  // Notify single
  tbody.querySelectorAll('.notify-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      updateHold(btn.dataset.id, { status: 'notified' });
      showToast('Patron notified for pickup.', 'success');
      renderKPIs(); renderHoldsTable();
    });
  });

  // Checkout hold (convert to circulation)
  tbody.querySelectorAll('.checkout-hold-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const hold = getHolds().find(h => h.id === btn.dataset.id);
      if (!hold) return;
      addCirculationLog({ patron: hold.patron, book: hold.title, action: 'Checkout', issued: today(), due: daysFromNow(14), status: 'active' });
      removeHolds([hold.id]);
      showToast(`"${hold.title}" checked out from hold for ${hold.patron}.`, 'success');
      renderKPIs(); renderHoldsTable();
    });
  });

  // Cancel single
  tbody.querySelectorAll('.cancel-hold-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      updateHold(btn.dataset.id, { status: 'cancelled' });
      showToast('Hold cancelled.', 'warning');
      renderKPIs(); renderHoldsTable();
    });
  });

  // Delete
  tbody.querySelectorAll('.delete-hold-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      removeHolds([btn.dataset.id]);
      showToast('Hold record deleted.', 'success');
      renderKPIs(); renderHoldsTable();
    });
  });
}

/* ── Helpers ─────────────────────────────────────────────────────── */
function holdStatusBadge(s) {
  const map = { pending: 'badge-amber', ready: 'badge-green', notified: 'badge-blue', expired: 'badge-red', cancelled: 'badge-gray' };
  return map[s] || 'badge-gray';
}
function branchLabel(b) {
  const map = { main: 'Main', north: 'North', south: 'South', digital: 'Digital' };
  return map[b] || b;
}
function escHtml(str) {
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
