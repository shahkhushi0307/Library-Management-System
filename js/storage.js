// Shared localStorage state and session helper (Member 1 + Member 4 additions)

/* ── Generic helpers ──────────────────────────────────────────────── */
function lsGet(key, fallback = null) {
  try {
    const v = localStorage.getItem(key);
    return v !== null ? JSON.parse(v) : fallback;
  } catch { return fallback; }
}
function lsSet(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

/* ── Seed helpers (run once) ─────────────────────────────────────── */
function seedIfEmpty(key, seedFn) {
  if (!localStorage.getItem(key)) lsSet(key, seedFn());
}

/* ── Circulation Logs ─────────────────────────────────────────────── */
function getCirculationLogs() {
  return lsGet('circ_logs', []);
}
function saveCirculationLogs(logs) {
  lsSet('circ_logs', logs);
}
function addCirculationLog(entry) {
  const logs = getCirculationLogs();
  entry.id   = entry.id   || 'LN-' + String(Date.now()).slice(-6);
  entry.time = entry.time || new Date().toISOString();
  logs.unshift(entry);
  saveCirculationLogs(logs);
  logActivity({ icon: '📖', text: `${entry.action}: "${entry.book}" → ${entry.patron}`, color: 'green' });
  return entry;
}
function updateCirculationLog(id, patch) {
  const logs = getCirculationLogs().map(l => l.id === id ? { ...l, ...patch } : l);
  saveCirculationLogs(logs);
}

/* ── Holds ────────────────────────────────────────────────────────── */
function getHolds() {
  return lsGet('holds', []);
}
function saveHolds(holds) {
  lsSet('holds', holds);
}
function addHold(hold) {
  const holds = getHolds();
  hold.id      = hold.id      || 'H-' + String(Date.now()).slice(-5);
  hold.placed  = hold.placed  || new Date().toISOString();
  hold.status  = hold.status  || 'pending';
  holds.unshift(hold);
  saveHolds(holds);
  return hold;
}
function updateHold(id, patch) {
  const holds = getHolds().map(h => h.id === id ? { ...h, ...patch } : h);
  saveHolds(holds);
}
function removeHolds(ids) {
  const holds = getHolds().filter(h => !ids.includes(h.id));
  saveHolds(holds);
}

/* ── E-Books ─────────────────────────────────────────────────────── */
function getEbooks() {
  return lsGet('ebooks', []);
}
function saveEbooks(books) {
  lsSet('ebooks', books);
}
function addEbook(book) {
  const books = getEbooks();
  book.id        = book.id        || 'EB-' + String(Date.now()).slice(-5);
  book.createdAt = book.createdAt || new Date().toISOString();
  book.downloads = book.downloads || 0;
  books.unshift(book);
  saveEbooks(books);
  logActivity({ icon: '💻', text: `E-Book "${book.title}" ${book.status === 'published' ? 'published' : 'saved as draft'}.`, color: 'blue' });
  return book;
}
function updateEbook(id, patch) {
  const books = getEbooks().map(b => b.id === id ? { ...b, ...patch } : b);
  saveEbooks(books);
}
function deleteEbook(id) {
  const books = getEbooks().filter(b => b.id !== id);
  saveEbooks(books);
}

/* ── Patrons (stub — real data from Member 1) ────────────────────── */
function getPatrons() {
  return lsGet('patrons', [
    { id: 'P-001', name: 'Alice Johnson', email: 'alice@example.com', active: true },
    { id: 'P-002', name: 'Bob Martinez',  email: 'bob@example.com',   active: true },
    { id: 'P-003', name: 'Carol White',   email: 'carol@example.com', active: true },
    { id: 'P-004', name: 'David Kim',     email: 'david@example.com', active: false },
    { id: 'P-005', name: 'Eva Lopez',     email: 'eva@example.com',   active: true },
    { id: 'P-006', name: 'Frank Zhang',   email: 'frank@example.com', active: true },
  ]);
}

/* ── Total Books (stub) ──────────────────────────────────────────── */
function getTotalBooks() {
  return lsGet('total_books', 1248);
}

/* ── Activity Log ────────────────────────────────────────────────── */
function getActivityLog() {
  return lsGet('activity_log', []);
}
function logActivity({ icon, text, color }) {
  const logs = getActivityLog();
  logs.unshift({ icon, text, color, time: new Date().toISOString() });
  lsSet('activity_log', logs.slice(0, 100)); // cap at 100
}
function clearActivityLog() {
  lsSet('activity_log', []);
}

/* ── Report Schedules ────────────────────────────────────────────── */
function getReportSchedules() {
  return lsGet('report_schedules', []);
}
function addReportSchedule(s) {
  const list = getReportSchedules();
  s.id = 'SCH-' + String(Date.now()).slice(-5);
  list.push(s);
  lsSet('report_schedules', list);
  return s;
}
function removeReportSchedule(id) {
  lsSet('report_schedules', getReportSchedules().filter(s => s.id !== id));
}

/* ── Recent Exports ──────────────────────────────────────────────── */
function getRecentExports() {
  return lsGet('recent_exports', []);
}
function addRecentExport(entry) {
  const list = getRecentExports();
  entry.id   = 'EX-' + String(Date.now()).slice(-5);
  entry.time = new Date().toISOString();
  list.unshift(entry);
  lsSet('recent_exports', list.slice(0, 20));
}

/* ── Report Queue ────────────────────────────────────────────────── */
function getReportQueue() {
  return lsGet('report_queue', []);
}
function addToReportQueue(entry) {
  const q = getReportQueue();
  entry.id     = 'RQ-' + String(Date.now()).slice(-5);
  entry.queued = new Date().toISOString();
  entry.status = 'processing';
  q.unshift(entry);
  lsSet('report_queue', q.slice(0, 10));
  // Simulate completion after 2 s
  setTimeout(() => {
    const updated = getReportQueue().map(r => r.id === entry.id ? { ...r, status: 'ready' } : r);
    lsSet('report_queue', updated);
  }, 2000);
  return entry;
}

/* ── Utility ─────────────────────────────────────────────────────── */
function formatTime(isoStr) {
  if (!isoStr) return '—';
  const d = new Date(isoStr);
  const now = new Date();
  const diff = Math.floor((now - d) / 1000);
  if (diff < 60)  return 'just now';
  if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
  if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
function formatDate(isoStr) {
  if (!isoStr) return '—';
  return new Date(isoStr).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}
function today() {
  return new Date().toISOString().split('T')[0];
}
function daysFromNow(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().split('T')[0];
}

/* ── Toast ────────────────────────────────────────────────────────── */
function showToast(msg, type = 'default', duration = 3000) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${type === 'success' ? '✅' : type === 'error' ? '❌' : type === 'warning' ? '⚠️' : 'ℹ️'}</span><span>${msg}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.animation = 'fadeOut .3s ease forwards';
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

/* ── Sidebar renderer ────────────────────────────────────────────── */
function renderSidebar(activePage) {
  const el = document.getElementById('admin-sidebar');
  if (!el) return;

  const navItems = [
    { href: 'admin-dashboard.html',   icon: '🏠', label: 'Dashboard',      key: 'dashboard' },
    { href: '../pages/catalog.html',   icon: '📚', label: 'Catalog / Books', key: 'catalog' },
    { href: 'admin-ebooks.html',       icon: '💻', label: 'E-Books',         key: 'ebooks', badge: null },
    { href: '#',                        icon: '👥', label: 'Patrons',         key: 'patrons' },
    { href: 'admin-circulation.html',  icon: '🔄', label: 'Circulation',     key: 'circulation' },
    { href: 'admin-holds.html',        icon: '🔖', label: 'Holds',           key: 'holds', badge: getHolds().filter(h => h.status === 'pending').length || null },
    { href: 'admin-reports.html',      icon: '📊', label: 'Reports',         key: 'reports' },
    { href: '#',                        icon: '⚙️', label: 'Settings',        key: 'settings' },
  ];

  el.innerHTML = `
    <div class="sidebar-brand">
      <div class="brand-icon">📚</div>
      <div>
        <div class="brand-name">BookVault</div>
        <div class="brand-role">Admin Console</div>
      </div>
    </div>
    <ul class="sidebar-nav">
      <li class="nav-section">Main Menu</li>
      ${navItems.map(item => `
        <li>
          <a href="${item.href}" class="${item.key === activePage ? 'active' : ''}">
            <span class="nav-icon">${item.icon}</span>
            <span>${item.label}</span>
            ${item.badge ? `<span class="nav-badge">${item.badge}</span>` : ''}
          </a>
        </li>`).join('')}
    </ul>
    <div class="sidebar-footer">
      <div class="avatar">A</div>
      <div class="user-info">
        <div class="user-name">Admin User</div>
        <div class="user-email">admin@bookvault.com</div>
      </div>
    </div>`;
}

/* ── Seed demo data on first load ────────────────────────────────── */
(function seedDemoData() {
  seedIfEmpty('circ_logs', () => [
    { id:'LN-001', patron:'Alice Johnson', book:'The Great Gatsby',         action:'Checkout', issued:'2025-07-01', due:'2025-07-15', status:'active' },
    { id:'LN-002', patron:'Bob Martinez',  book:'To Kill a Mockingbird',    action:'Checkout', issued:'2025-06-20', due:'2025-07-04', status:'overdue' },
    { id:'LN-003', patron:'Carol White',   book:'1984',                     action:'Return',   issued:'2025-06-10', due:'2025-06-24', status:'returned' },
    { id:'LN-004', patron:'Eva Lopez',     book:'Pride and Prejudice',      action:'Renew',    issued:'2025-06-28', due:'2025-07-19', status:'renewed' },
    { id:'LN-005', patron:'Frank Zhang',   book:'The Catcher in the Rye',   action:'Checkout', issued:'2025-07-05', due:'2025-07-19', status:'active' },
    { id:'LN-006', patron:'Alice Johnson', book:'Brave New World',          action:'Checkout', issued:'2025-06-15', due:'2025-06-29', status:'overdue' },
    { id:'LN-007', patron:'Bob Martinez',  book:'The Hobbit',               action:'Return',   issued:'2025-06-25', due:'2025-07-09', status:'returned' },
    { id:'LN-008', patron:'Carol White',   book:'Harry Potter and the Sorcerer\'s Stone', action:'Checkout', issued:'2025-07-03', due:'2025-07-17', status:'active' },
  ]);
  seedIfEmpty('holds', () => [
    { id:'H-001', patron:'Alice Johnson', title:'Atomic Habits',      branch:'main',  placed:'2025-07-01', expires:'2025-07-08', status:'ready',     position:1 },
    { id:'H-002', patron:'Bob Martinez',  title:'Sapiens',            branch:'north', placed:'2025-06-30', expires:'2025-07-07', status:'pending',   position:2 },
    { id:'H-003', patron:'Carol White',   title:'The Midnight Library',branch:'south',placed:'2025-06-28', expires:'2025-07-05', status:'notified',  position:1 },
    { id:'H-004', patron:'David Kim',     title:'Dune',               branch:'main',  placed:'2025-06-25', expires:'2025-07-02', status:'expired',   position:3 },
    { id:'H-005', patron:'Eva Lopez',     title:'The Alchemist',      branch:'digital',placed:'2025-07-04',expires:'2025-07-11', status:'pending',   position:1 },
    { id:'H-006', patron:'Frank Zhang',   title:'Educated',           branch:'north', placed:'2025-07-03', expires:'2025-07-10', status:'pending',   position:2 },
  ]);
  seedIfEmpty('ebooks', () => [
    { id:'EB-001', title:'Atomic Habits',         author:'James Clear',     genre:'Non-Fiction', status:'published', downloads:142, copies:5, loan:14, isbn:'978-0-7352-1452-7' },
    { id:'EB-002', title:'The Midnight Library',  author:'Matt Haig',       genre:'Fiction',     status:'published', downloads: 98, copies:3, loan:14, isbn:'978-0-525-55947-4' },
    { id:'EB-003', title:'Sapiens',               author:'Yuval Noah Harari',genre:'History',    status:'published', downloads:201, copies:8, loan:21, isbn:'978-0-06-231609-7' },
    { id:'EB-004', title:'Deep Work',             author:'Cal Newport',     genre:'Non-Fiction', status:'draft',     downloads:  0, copies:2, loan:14, isbn:'978-1-4555-8669-1' },
    { id:'EB-005', title:'The Alchemist',         author:'Paulo Coelho',    genre:'Fiction',     status:'published', downloads: 73, copies:4, loan: 7, isbn:'978-0-06-112241-5' },
  ]);
  seedIfEmpty('activity_log', () => [
    { icon:'📖', text:'Checkout: "The Great Gatsby" → Alice Johnson',    color:'green', time: new Date(Date.now()-1*60000).toISOString() },
    { icon:'↩️', text:'Return: "1984" ← Carol White',                   color:'blue',  time: new Date(Date.now()-5*60000).toISOString() },
    { icon:'🔄', text:'Renew: "Pride and Prejudice" for Eva Lopez',      color:'indigo',time: new Date(Date.now()-12*60000).toISOString() },
    { icon:'🔖', text:'Hold placed: "Sapiens" by Bob Martinez',          color:'amber', time: new Date(Date.now()-30*60000).toISOString() },
    { icon:'💻', text:'E-Book "Atomic Habits" published',                color:'blue',  time: new Date(Date.now()-60*60000).toISOString() },
  ]);
})();
