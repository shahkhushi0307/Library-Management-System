// Admin E-Book Management and Upload logic (Member 4)

var ebookSearch = '';
var ebookStatus = 'all';

document.addEventListener('DOMContentLoaded', function() {
  renderSidebar('ebooks');
  renderEbookCatalog();
  setupCatalogFilters();
  setupUploadPanel();
  setupDropZone();
  setupUploadForm();
});

// ---- Catalog Filters ----

function setupCatalogFilters() {
  document.getElementById('ebook-search').addEventListener('input', function(e) {
    ebookSearch = e.target.value.toLowerCase();
    renderEbookCatalog();
  });

  document.getElementById('ebook-status-filter').addEventListener('change', function(e) {
    ebookStatus = e.target.value;
    renderEbookCatalog();
  });
}

// ---- Catalog Table ----

function renderEbookCatalog() {
  var tbody    = document.getElementById('ebook-catalog-body');
  var books    = getEbooks();
  var filtered = [];

  for (var i = 0; i < books.length; i++) {
    var b = books[i];

    if (ebookStatus !== 'all' && b.status !== ebookStatus) { continue; }

    if (ebookSearch) {
      var haystack = (b.title + ' ' + b.author + ' ' + (b.genre || '')).toLowerCase();
      if (haystack.indexOf(ebookSearch) === -1) { continue; }
    }

    filtered.push(b);
  }

  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;color:#94a3b8;padding:2rem;">No e-books found.</td></tr>';
    return;
  }

  var html = '';
  for (var j = 0; j < filtered.length; j++) {
    var book       = filtered[j];
    var color      = getCoverColor(book.genre);
    var icon       = getGenreIcon(book.genre);
    var statusBadge = book.status === 'published' ? 'badge-green' : 'badge-amber';
    var actionBtn  = '';

    if (book.status === 'draft') {
      actionBtn = '<button class="btn btn-success btn-xs publish-btn" data-id="' + book.id + '">▶ Publish</button> ';
    } else {
      actionBtn = '<button class="btn btn-ghost btn-xs unpublish-btn" data-id="' + book.id + '">⏸ Unpublish</button> ';
    }

    actionBtn += '<button class="btn btn-ghost btn-xs edit-btn" data-id="' + book.id + '">✏️ Edit</button> ';
    actionBtn += '<button class="btn btn-danger btn-xs delete-btn" data-id="' + book.id + '">🗑</button>';

    html += '<tr>';
    html += '<td><div style="width:36px;height:48px;border-radius:4px;background:' + color + ';display:flex;align-items:center;justify-content:center;font-size:1.1rem;">' + icon + '</div></td>';
    html += '<td><div style="font-weight:600;font-size:.88rem;">' + escHtml(book.title) + '</div><div class="text-muted">' + escHtml(book.author) + '</div></td>';
    html += '<td><span class="badge badge-gray">' + (book.genre || 'General') + '</span></td>';
    html += '<td><span class="badge ' + statusBadge + '">' + book.status + '</span></td>';
    html += '<td style="font-weight:600;">' + (book.downloads || 0) + '</td>';
    html += '<td>' + (book.copies || 1) + '</td>';
    html += '<td>' + (book.loan || 14) + 'd</td>';
    html += '<td><div style="display:flex;gap:.35rem;">' + actionBtn + '</div></td>';
    html += '</tr>';
  }

  tbody.innerHTML = html;

  // Publish
  var publishBtns = tbody.querySelectorAll('.publish-btn');
  for (var p = 0; p < publishBtns.length; p++) {
    publishBtns[p].addEventListener('click', function() {
      updateEbook(this.getAttribute('data-id'), { status: 'published' });
      showToast('E-Book published.', 'success');
      logActivity('💻', 'E-Book published');
      renderEbookCatalog();
    });
  }

  // Unpublish
  var unpublishBtns = tbody.querySelectorAll('.unpublish-btn');
  for (var u = 0; u < unpublishBtns.length; u++) {
    unpublishBtns[u].addEventListener('click', function() {
      updateEbook(this.getAttribute('data-id'), { status: 'draft' });
      showToast('E-Book moved to draft.', 'warning');
      renderEbookCatalog();
    });
  }

  // Edit
  var editBtns = tbody.querySelectorAll('.edit-btn');
  for (var e2 = 0; e2 < editBtns.length; e2++) {
    editBtns[e2].addEventListener('click', function() {
      var id    = this.getAttribute('data-id');
      var books2 = getEbooks();
      var found = null;
      for (var k = 0; k < books2.length; k++) {
        if (books2[k].id === id) { found = books2[k]; break; }
      }
      if (!found) { return; }

      showUploadPanel();
      document.getElementById('eb-title').value       = found.title;
      document.getElementById('eb-author').value      = found.author;
      document.getElementById('eb-genre').value       = found.genre || 'Fiction';
      document.getElementById('eb-isbn').value        = found.isbn || '';
      document.getElementById('eb-copies').value      = found.copies || 1;
      document.getElementById('eb-loan').value        = String(found.loan || 14);
      document.getElementById('eb-description').value = found.description || '';
      document.getElementById('eb-publish-toggle').checked = found.status === 'published';
      document.getElementById('upload-submit-btn').setAttribute('data-edit-id', found.id);
      document.getElementById('upload-submit-btn').textContent = '💾 Save Changes';
    });
  }

  // Delete
  var deleteBtns = tbody.querySelectorAll('.delete-btn');
  for (var d = 0; d < deleteBtns.length; d++) {
    deleteBtns[d].addEventListener('click', function() {
      if (!confirm('Delete this e-book?')) { return; }
      deleteEbook(this.getAttribute('data-id'));
      showToast('E-Book deleted.', 'success');
      renderEbookCatalog();
    });
  }
}

// ---- Upload Panel ----

function setupUploadPanel() {
  document.getElementById('show-upload-btn').addEventListener('click', showUploadPanel);
  document.getElementById('close-upload-btn').addEventListener('click', hideUploadPanel);
}

function showUploadPanel() {
  document.getElementById('upload-panel').style.display = 'block';
  document.getElementById('upload-panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function hideUploadPanel() {
  document.getElementById('upload-panel').style.display = 'none';
  document.getElementById('ebook-upload-form').reset();
  document.getElementById('file-preview').style.display = 'none';
  document.getElementById('upload-submit-btn').removeAttribute('data-edit-id');
  document.getElementById('upload-submit-btn').textContent = '📤 Upload & Publish';
}

// ---- Drag & Drop Zone ----

function setupDropZone() {
  var zone      = document.getElementById('drop-zone');
  var fileInput = document.getElementById('ebook-file-input');

  document.getElementById('browse-link').addEventListener('click', function() {
    fileInput.click();
  });

  fileInput.addEventListener('change', function() {
    if (fileInput.files[0]) {
      handleFileSelect(fileInput.files[0]);
    }
  });

  zone.addEventListener('dragover', function(e) {
    e.preventDefault();
    zone.classList.add('drag-over');
  });

  zone.addEventListener('dragleave', function() {
    zone.classList.remove('drag-over');
  });

  zone.addEventListener('drop', function(e) {
    e.preventDefault();
    zone.classList.remove('drag-over');
    if (e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  });

  document.getElementById('remove-file-btn').addEventListener('click', function() {
    fileInput.value = '';
    document.getElementById('file-preview').style.display = 'none';
  });
}

function handleFileSelect(file) {
  var name = file.name;
  if (!name.endsWith('.pdf') && !name.endsWith('.epub')) {
    showToast('Only PDF and EPUB files are supported.', 'error');
    return;
  }
  var sizeKB = (file.size / 1024).toFixed(1);
  document.getElementById('file-name').textContent = name + ' (' + sizeKB + ' KB)';
  document.getElementById('file-preview').style.display = 'block';

  var titleInput = document.getElementById('eb-title');
  if (!titleInput.value) {
    titleInput.value = name.replace(/\.(pdf|epub)$/i, '').replace(/[-_]/g, ' ');
  }
}

// ---- Upload Form ----

function setupUploadForm() {
  var form       = document.getElementById('ebook-upload-form');
  var submitBtn  = document.getElementById('upload-submit-btn');
  var draftBtn   = document.getElementById('save-draft-btn');
  var publishChk = document.getElementById('eb-publish-toggle');

  publishChk.addEventListener('change', function() {
    if (!submitBtn.getAttribute('data-edit-id')) {
      submitBtn.textContent = publishChk.checked ? '📤 Upload & Publish' : '💾 Save as Draft';
    }
  });

  draftBtn.addEventListener('click', function() {
    publishChk.checked = false;
    form.requestSubmit();
  });

  form.addEventListener('submit', function(e) {
    e.preventDefault();

    var title  = document.getElementById('eb-title').value.trim();
    var author = document.getElementById('eb-author').value.trim();

    if (!title || !author) {
      showToast('Title and Author are required.', 'warning');
      return;
    }

    var payload = {
      title:       title,
      author:      author,
      genre:       document.getElementById('eb-genre').value,
      isbn:        document.getElementById('eb-isbn').value.trim(),
      copies:      parseInt(document.getElementById('eb-copies').value, 10) || 1,
      loan:        parseInt(document.getElementById('eb-loan').value, 10) || 14,
      description: document.getElementById('eb-description').value.trim(),
      status:      publishChk.checked ? 'published' : 'draft'
    };

    var editId = submitBtn.getAttribute('data-edit-id');
    if (editId) {
      updateEbook(editId, payload);
      showToast('"' + title + '" updated.', 'success');
    } else {
      addEbook(payload);
      var msg = payload.status === 'published' ? 'published' : 'saved as draft';
      showToast('"' + title + '" ' + msg + '.', 'success');
    }

    hideUploadPanel();
    renderEbookCatalog();
  });
}

// ---- Helpers ----

function getCoverColor(genre) {
  if (genre === 'Fiction')      { return '#dbeafe'; }
  if (genre === 'Non-Fiction')  { return '#dcfce7'; }
  if (genre === 'Science')      { return '#e0e7ff'; }
  if (genre === 'History')      { return '#fef3c7'; }
  if (genre === 'Technology')   { return '#f3e8ff'; }
  if (genre === 'Biography')    { return '#fce7f3'; }
  if (genre === 'Children')     { return '#fed7aa'; }
  return '#f1f5f9';
}

function getGenreIcon(genre) {
  if (genre === 'Fiction')      { return '📖'; }
  if (genre === 'Non-Fiction')  { return '📝'; }
  if (genre === 'Science')      { return '🔬'; }
  if (genre === 'History')      { return '🏛️'; }
  if (genre === 'Technology')   { return '💡'; }
  if (genre === 'Biography')    { return '👤'; }
  if (genre === 'Children')     { return '🧸'; }
  return '📄';
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
