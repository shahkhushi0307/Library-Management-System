// Admin Circulation Desk logic (Member 4)
'use strict';

document.addEventListener('DOMContentLoaded', () => {
  renderSidebar('circulation');
  initScanBar();
  initCheckoutForm();
  initReturnForm();
  initRenewForm();
  renderCircLogs();
  initCircFilters();

  // Pre-fill barcode from URL hash
  const hash = window.location.hash.replace('#', '');
  if (['checkout','return','renew'].includes(hash)) {
    document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
});

/* ── Scan Bar ─────────────────────────────────────────────────────── */
function initScanBar() {
  const input  = document.getElementById('barcode-input');
  const scanBtn = document.getElementById('scan-btn');

  scanBtn.addEventListener('click', () => {
    const val = input.value.trim();
    if (!val) { showToast('Enter a barcode or ISBN first.', 'warning'); return; }
    // Autofill the checkout form barcode field
    document.getElementById('co-book').value = val;
    document.getElementById('checkout').scrollIntoView({ behavior: 'smooth', block: 'center' });
    showToast(`Barcode "${val}" loaded into checkout form.`, 'success');
    input.value = '';
  });

  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') scanBtn.click();
  });
}

/* ── Checkout Form ────────────────────────────────────────────────── */
function initCheckoutForm() {
  const form = document.getElementById('checkout-form');

  // Default due date = 14 days out
  document.getElementById('co-due').value = daysFromNow(14);

  form.addEventListener('submit', e => {
    e.preventDefault();
    const patron = document.getElementById('co-patron').value.trim();
    const book   = document.getElementById('co-book').value.trim();
    const due    = document.getElementById('co-due').value;

    if (!patron || !book || !due) { showToast('All fields are required.', 'warning'); return; }

    const entry = addCirculationLog({
      patron,
      book,
      action: 'Checkout',
      issued: today(),
      due,
      status: 'active',
    });

    showToast(`"${book}" checked out to ${patron}. Due ${formatDate(due)}.`, 'success');
    form.reset();
    document.getElementById('co-due').value = daysFromNow(14);
    renderCircLogs();
  });
}

/* ── Return Form ──────────────────────────────────────────────────── */
function initReturnForm() {
  const form = document.getElementById('return-form');

  form.addEventListener('submit', e => {
    e.preventDefault();
    const book      = document.getElementById('ret-book').value.trim();
    const condition = document.getElementById('ret-condition').value;
    const notes     = document.getElementById('ret-notes').value.trim();

    if (!book) { showToast('Book barcode is required.', 'warning'); return; }

    // Find the most recent active/overdue loan for this book
    const logs = getCirculationLogs();
    const existing = logs.find(l => l.book.toLowerCase() === book.toLowerCase() && ['active','overdue'].includes(l.status));

    if (existing) {
      updateCirculationLog(existing.id, { status: 'returned', returnedAt: new Date().toISOString(), condition, notes });
      showToast(`"${book}" returned. Condition: ${condition}.`, 'success');
    } else {
      addCirculationLog({ patron: 'Walk-in', book, action: 'Return', issued: '', due: '', status: 'returned', condition, notes });
      showToast(`Return recorded for "${book}".`, 'success');
    }

    logActivity({ icon: '↩️', text: `Return: "${book}" — Condition: ${condition}`, color: 'green' });
    form.reset();
    renderCircLogs();
  });
}

/* ── Renew Form ───────────────────────────────────────────────────── */
function initRenewForm() {
  const form = document.getElementById('renew-form');

  form.addEventListener('submit', e => {
    e.preventDefault();
    const patron  = document.getElementById('ren-patron').value.trim();
    const book    = document.getElementById('ren-book').value.trim();
    const extDays = parseInt(document.getElementById('ren-extend').value, 10);

    if (!patron || !book) { showToast('Patron and book are required.', 'warning'); return; }

    const logs    = getCirculationLogs();
    const existing = logs.find(l =>
      l.book.toLowerCase() === book.toLowerCase() &&
      l.patron.toLowerCase().includes(patron.toLowerCase()) &&
      ['active','overdue'].includes(l.status)
    );

    if (existing) {
      const newDue = new Date(existing.due || new Date());
      newDue.setDate(newDue.getDate() + extDays);
      const newDueStr = newDue.toISOString().split('T')[0];
      updateCirculationLog(existing.id, { status: 'renewed', due: newDueStr, renewedAt: new Date().toISOString() });
      showToast(`Renewed for ${extDays} days. New due date: ${formatDate(newDueStr)}.`, 'success');
      logActivity({ icon: '🔄', text: `Renew: "${book}" for ${patron} — ${extDays} days extended`, color: 'blue' });
    } else {
      addCirculationLog({ patron, book, action: 'Renew', issued: today(), due: daysFromNow(extDays), status: 'renewed' });
      showToast(`Renewal recorded for "${book}".`, 'success');
    }

    form.reset();
    renderCircLogs();
  });
}

/* ── Circulation Logs Table ───────────────────────────────────────── */
let circFilter = { search: '', status: 'all' };

function initCircFilters() {
  document.getElementById('circ-search').addEventListener('input', e => {
    circFilter.search = e.target.value.toLowerCase();
    renderCircLogs();
  });
  document.getElementById('circ-status-filter').addEventListener('change', e => {
    circFilter.status = e.target.value;
    renderCircLogs();
  });
}

function renderCircLogs() {
  const tbody = document.getElementById('circ-logs-body');
  let logs = getCirculationLogs();

  // Apply filters
  if (circFilter.status !== 'all') {
    logs = logs.filter(l => l.status === circFilter.status);
  }
  if (circFilter.search) {
    logs = logs.filter(l =>
      l.patron.toLowerCase().includes(circFilter.search) ||
      l.book.toLowerCase().includes(circFilter.search) ||
      (l.id || '').toLowerCase().includes(circFilter.search)
    );
  }

  if (!logs.length) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:var(--text-3);padding:2rem;">No records found.</td></tr>`;
    return;
  }

  tbody.innerHTML = logs.map(l => `
    <tr>
      <td><code style="font-size:.78rem;color:var(--text-2);">${l.id}</code></td>
      <td>${escHtml(l.patron)}</td>
      <td>${escHtml(l.book)}</td>
      <td>${l.issued ? formatDate(l.issued) : '—'}</td>
      <td>${l.due ? formatDate(l.due) : '—'}</td>
      <td><span class="badge ${statusBadge(l.status)}">${l.status}</span></td>
      <td>
        <div style="display:flex;gap:.4rem;">
          ${['active','overdue'].includes(l.status) ? `
            <button class="btn btn-ghost btn-xs remind-btn" data-id="${l.id}" data-patron="${escHtml(l.patron)}" title="Send reminder">📧 Remind</button>
            <button class="btn btn-warning btn-xs overdue-btn" data-id="${l.id}" title="Mark overdue">⚠️ Overdue</button>
          ` : ''}
          ${l.status === 'returned' || l.status === 'renewed' ? `<span style="color:var(--text-3);font-size:.78rem;">—</span>` : ''}
        </div>
      </td>
    </tr>`).join('');

  // Remind action
  tbody.querySelectorAll('.remind-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const patron = btn.dataset.patron;
      showToast(`Reminder sent to ${patron}.`, 'success');
      logActivity({ icon: '📧', text: `Reminder sent to ${patron}`, color: 'amber' });
    });
  });

  // Mark overdue action
  tbody.querySelectorAll('.overdue-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      updateCirculationLog(btn.dataset.id, { status: 'overdue' });
      showToast('Marked as overdue. Overdue notice queued.', 'warning');
      renderCircLogs();
    });
  });
}

function statusBadge(s) {
  const map = { active: 'badge-green', overdue: 'badge-red', returned: 'badge-gray', renewed: 'badge-blue' };
  return map[s] || 'badge-gray';
}

function escHtml(str) {
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
