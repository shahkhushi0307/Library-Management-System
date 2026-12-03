// Shared localStorage helpers, data functions, sidebar, toast, seed data (Member 4)

// ---- localStorage helpers ----

function lsGet(key, fallback) {
  var val = localStorage.getItem(key);
  if (val === null) {
    return fallback;
  }
  try {
    return JSON.parse(val);
  } catch (e) {
    return fallback;
  }
}

function lsSet(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function seedIfEmpty(key, data) {
  if (!localStorage.getItem(key)) {
    lsSet(key, data);
  }
}

// ---- Circulation Logs ----

function getCirculationLogs() {
  return lsGet('circ_logs', []);
}

function saveCirculationLogs(logs) {
  lsSet('circ_logs', logs);
}

function addCirculationLog(entry) {
  var logs = getCirculationLogs();
  if (!entry.id) {
    entry.id = 'LN-' + String(Date.now()).slice(-6);
  }
  if (!entry.time) {
    entry.time = new Date().toISOString();
  }
  logs.unshift(entry);
  saveCirculationLogs(logs);
  logActivity('📖', entry.action + ': "' + entry.book + '" to ' + entry.patron);
  return entry;
}

function updateCirculationLog(id, changes) {
  var logs = getCirculationLogs();
  for (var i = 0; i < logs.length; i++) {
    if (logs[i].id === id) {
      for (var key in changes) {
        logs[i][key] = changes[key];
      }
      break;
    }
  }
  saveCirculationLogs(logs);
}

// ---- Holds ----

function getHolds() {
  return lsGet('holds', []);
}

function saveHolds(holds) {
  lsSet('holds', holds);
}

function addHold(hold) {
  var holds = getHolds();
  if (!hold.id) {
    hold.id = 'H-' + String(Date.now()).slice(-5);
  }
  if (!hold.placed) {
    hold.placed = new Date().toISOString();
  }
  if (!hold.status) {
    hold.status = 'pending';
  }
  holds.unshift(hold);
  saveHolds(holds);
  return hold;
}

function updateHold(id, changes) {
  var holds = getHolds();
  for (var i = 0; i < holds.length; i++) {
    if (holds[i].id === id) {
      for (var key in changes) {
        holds[i][key] = changes[key];
      }
      break;
    }
  }
  saveHolds(holds);
}

function removeHolds(ids) {
  var holds = getHolds();
  var filtered = [];
  for (var i = 0; i < holds.length; i++) {
    if (ids.indexOf(holds[i].id) === -1) {
      filtered.push(holds[i]);
    }
  }
  saveHolds(filtered);
}

// ---- E-Books ----

function getEbooks() {
  return lsGet('ebooks', []);
}

function saveEbooks(books) {
  lsSet('ebooks', books);
}

function addEbook(book) {
  var books = getEbooks();
  if (!book.id) {
    book.id = 'EB-' + String(Date.now()).slice(-5);
  }
  if (!book.createdAt) {
    book.createdAt = new Date().toISOString();
  }
  if (!book.downloads) {
    book.downloads = 0;
  }
  books.unshift(book);
  saveEbooks(books);
  var msg = book.status === 'published' ? 'published' : 'saved as draft';
  logActivity('💻', 'E-Book "' + book.title + '" ' + msg);
  return book;
}

function updateEbook(id, changes) {
  var books = getEbooks();
  for (var i = 0; i < books.length; i++) {
    if (books[i].id === id) {
      for (var key in changes) {
        books[i][key] = changes[key];
      }
      break;
    }
  }
  saveEbooks(books);
}

function deleteEbook(id) {
  var books = getEbooks();
  var filtered = [];
  for (var i = 0; i < books.length; i++) {
    if (books[i].id !== id) {
      filtered.push(books[i]);
    }
  }
  saveEbooks(filtered);
}

// ---- Patrons (stub) ----

function getPatrons() {
  return lsGet('patrons', [
    { id: 'P-001', name: 'Alice Johnson', email: 'alice@example.com', active: true },
    { id: 'P-002', name: 'Bob Martinez',  email: 'bob@example.com',   active: true },
    { id: 'P-003', name: 'Carol White',   email: 'carol@example.com', active: true },
    { id: 'P-004', name: 'David Kim',     email: 'david@example.com', active: false },
    { id: 'P-005', name: 'Eva Lopez',     email: 'eva@example.com',   active: true },
    { id: 'P-006', name: 'Frank Zhang',   email: 'frank@example.com', active: true }
  ]);
}

function getTotalBooks() {
  return lsGet('total_books', 1248);
}

// ---- Activity Log ----

function getActivityLog() {
  return lsGet('activity_log', []);
}

function logActivity(icon, text) {
  var logs = getActivityLog();
  logs.unshift({ icon: icon, text: text, time: new Date().toISOString() });
  if (logs.length > 100) {
    logs = logs.slice(0, 100);
  }
  lsSet('activity_log', logs);
}

function clearActivityLog() {
  lsSet('activity_log', []);
}

// ---- Report Schedules ----

function getReportSchedules() {
  return lsGet('report_schedules', []);
}

function addReportSchedule(s) {
  var list = getReportSchedules();
  s.id = 'SCH-' + String(Date.now()).slice(-5);
  list.push(s);
  lsSet('report_schedules', list);
  return s;
}

function removeReportSchedule(id) {
  var list = getReportSchedules();
  var filtered = [];
  for (var i = 0; i < list.length; i++) {
    if (list[i].id !== id) {
      filtered.push(list[i]);
    }
  }
  lsSet('report_schedules', filtered);
}

// ---- Recent Exports ----

function getRecentExports() {
  return lsGet('recent_exports', []);
}

function addRecentExport(entry) {
  var list = getRecentExports();
  entry.id   = 'EX-' + String(Date.now()).slice(-5);
  entry.time = new Date().toISOString();
  list.unshift(entry);
  if (list.length > 20) {
    list = list.slice(0, 20);
  }
  lsSet('recent_exports', list);
}

// ---- Report Queue ----

function getReportQueue() {
  return lsGet('report_queue', []);
}

function addToReportQueue(entry) {
  var q = getReportQueue();
  entry.id     = 'RQ-' + String(Date.now()).slice(-5);
  entry.queued = new Date().toISOString();
  entry.status = 'processing';
  q.unshift(entry);
  if (q.length > 10) {
    q = q.slice(0, 10);
  }
  lsSet('report_queue', q);
  // mark ready after 2 seconds
  var entryId = entry.id;
  setTimeout(function() {
    var queue = getReportQueue();
    for (var i = 0; i < queue.length; i++) {
      if (queue[i].id === entryId) {
        queue[i].status = 'ready';
        break;
      }
    }
    lsSet('report_queue', queue);
  }, 2000);
  return entry;
}

// ---- Utility ----

function formatTime(isoStr) {
  if (!isoStr) { return '-'; }
  var d    = new Date(isoStr);
  var diff = Math.floor((Date.now() - d) / 1000);
  if (diff < 60)    { return 'just now'; }
  if (diff < 3600)  { return Math.floor(diff / 60) + 'm ago'; }
  if (diff < 86400) { return Math.floor(diff / 3600) + 'h ago'; }
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatDate(isoStr) {
  if (!isoStr) { return '-'; }
  return new Date(isoStr).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function today() {
  return new Date().toISOString().split('T')[0];
}

function daysFromNow(n) {
  var d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().split('T')[0];
}

// ---- Toast ----

function showToast(msg, type) {
  var container = document.getElementById('toast-container');
  if (!container) { return; }

  var icon = 'ℹ️';
  if (type === 'success') { icon = '✅'; }
  if (type === 'error')   { icon = '❌'; }
  if (type === 'warning') { icon = '⚠️'; }

  var toast = document.createElement('div');
  toast.className = 'toast ' + (type || '');
  toast.innerHTML = '<span>' + icon + '</span> <span>' + msg + '</span>';
  container.appendChild(toast);

  setTimeout(function() {
    toast.style.animation = 'fadeOut .3s ease forwards';
    setTimeout(function() {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    }, 300);
  }, 3000);
}

// ---- Sidebar ----

function renderSidebar(activePage) {
  var el = document.getElementById('admin-sidebar');
  if (!el) { return; }

  var pendingHolds = 0;
  var holds = getHolds();
  for (var i = 0; i < holds.length; i++) {
    if (holds[i].status === 'pending') { pendingHolds++; }
  }

  var links = [
    { href: 'admin-dashboard.html',  icon: '🏠', label: 'Dashboard',     key: 'dashboard' },
    { href: '../pages/catalog.html', icon: '📚', label: 'Catalog/Books', key: 'catalog' },
    { href: 'admin-ebooks.html',     icon: '💻', label: 'E-Books',       key: 'ebooks' },
    { href: '#',                      icon: '👥', label: 'Patrons',       key: 'patrons' },
    { href: 'admin-circulation.html',icon: '🔄', label: 'Circulation',   key: 'circulation' },
    { href: 'admin-holds.html',      icon: '🔖', label: 'Holds',         key: 'holds', badge: pendingHolds > 0 ? pendingHolds : 0 },
    { href: 'admin-reports.html',    icon: '📊', label: 'Reports',       key: 'reports' },
    { href: '#',                      icon: '⚙️', label: 'Settings',      key: 'settings' }
  ];

  var navHtml = '';
  for (var j = 0; j < links.length; j++) {
    var item      = links[j];
    var activeClass = item.key === activePage ? ' class="active"' : '';
    var badge     = '';
    if (item.badge) {
      badge = '<span class="nav-badge">' + item.badge + '</span>';
    }
    navHtml += '<li><a href="' + item.href + '"' + activeClass + '>';
    navHtml += '<span class="nav-icon">' + item.icon + '</span>';
    navHtml += '<span>' + item.label + '</span>' + badge;
    navHtml += '</a></li>';
  }

  el.innerHTML =
    '<div class="sidebar-brand">' +
      '<div class="brand-icon">📚</div>' +
      '<div>' +
        '<div class="brand-name">BookVault</div>' +
        '<div class="brand-role">Admin Console</div>' +
      '</div>' +
    '</div>' +
    '<ul class="sidebar-nav">' +
      '<li class="nav-section">Main Menu</li>' +
      navHtml +
    '</ul>' +
    '<div class="sidebar-footer">' +
      '<div class="avatar">A</div>' +
      '<div class="user-info">' +
        '<div class="user-name">Admin User</div>' +
        '<div class="user-email">admin@bookvault.com</div>' +
      '</div>' +
    '</div>';
}

// ---- Seed demo data (runs once on first visit) ----

seedIfEmpty('circ_logs', [
  { id:'LN-001', patron:'Alice Johnson', book:'The Great Gatsby',       action:'Checkout', issued:'2025-07-01', due:'2025-07-15', status:'active'   },
  { id:'LN-002', patron:'Bob Martinez',  book:'To Kill a Mockingbird',  action:'Checkout', issued:'2025-06-20', due:'2025-07-04', status:'overdue'  },
  { id:'LN-003', patron:'Carol White',   book:'1984',                   action:'Return',   issued:'2025-06-10', due:'2025-06-24', status:'returned' },
  { id:'LN-004', patron:'Eva Lopez',     book:'Pride and Prejudice',    action:'Renew',    issued:'2025-06-28', due:'2025-07-19', status:'renewed'  },
  { id:'LN-005', patron:'Frank Zhang',   book:'The Catcher in the Rye', action:'Checkout', issued:'2025-07-05', due:'2025-07-19', status:'active'   },
  { id:'LN-006', patron:'Alice Johnson', book:'Brave New World',        action:'Checkout', issued:'2025-06-15', due:'2025-06-29', status:'overdue'  },
  { id:'LN-007', patron:'Bob Martinez',  book:'The Hobbit',             action:'Return',   issued:'2025-06-25', due:'2025-07-09', status:'returned' },
  { id:'LN-008', patron:'Carol White',   book:'Harry Potter Vol 1',     action:'Checkout', issued:'2025-07-03', due:'2025-07-17', status:'active'   }
]);

seedIfEmpty('holds', [
  { id:'H-001', patron:'Alice Johnson', title:'Atomic Habits',       branch:'main',    placed:'2025-07-01', expires:'2025-07-08', status:'ready'    },
  { id:'H-002', patron:'Bob Martinez',  title:'Sapiens',             branch:'north',   placed:'2025-06-30', expires:'2025-07-07', status:'pending'  },
  { id:'H-003', patron:'Carol White',   title:'The Midnight Library',branch:'south',   placed:'2025-06-28', expires:'2025-07-05', status:'notified' },
  { id:'H-004', patron:'David Kim',     title:'Dune',                branch:'main',    placed:'2025-06-25', expires:'2025-07-02', status:'expired'  },
  { id:'H-005', patron:'Eva Lopez',     title:'The Alchemist',       branch:'digital', placed:'2025-07-04', expires:'2025-07-11', status:'pending'  },
  { id:'H-006', patron:'Frank Zhang',   title:'Educated',            branch:'north',   placed:'2025-07-03', expires:'2025-07-10', status:'pending'  }
]);

seedIfEmpty('ebooks', [
  { id:'EB-001', title:'Atomic Habits',        author:'James Clear',      genre:'Non-Fiction', status:'published', downloads:142, copies:5, loan:14, isbn:'978-0-7352-1452-7' },
  { id:'EB-002', title:'The Midnight Library', author:'Matt Haig',        genre:'Fiction',     status:'published', downloads: 98, copies:3, loan:14, isbn:'978-0-525-55947-4' },
  { id:'EB-003', title:'Sapiens',              author:'Yuval Noah Harari',genre:'History',     status:'published', downloads:201, copies:8, loan:21, isbn:'978-0-06-231609-7' },
  { id:'EB-004', title:'Deep Work',            author:'Cal Newport',      genre:'Non-Fiction', status:'draft',     downloads:  0, copies:2, loan:14, isbn:'978-1-4555-8669-1' },
  { id:'EB-005', title:'The Alchemist',        author:'Paulo Coelho',     genre:'Fiction',     status:'published', downloads: 73, copies:4, loan: 7, isbn:'978-0-06-112241-5' }
]);

seedIfEmpty('activity_log', [
  { icon:'📖', text:'Checkout: "The Great Gatsby" to Alice Johnson', time: new Date(Date.now() - 60000).toISOString()   },
  { icon:'↩️', text:'Return: "1984" from Carol White',               time: new Date(Date.now() - 300000).toISOString()  },
  { icon:'🔄', text:'Renew: "Pride and Prejudice" for Eva Lopez',    time: new Date(Date.now() - 720000).toISOString()  },
  { icon:'🔖', text:'Hold placed: "Sapiens" by Bob Martinez',        time: new Date(Date.now() - 1800000).toISOString() },
  { icon:'💻', text:'E-Book "Atomic Habits" published',              time: new Date(Date.now() - 3600000).toISOString() }
]);
