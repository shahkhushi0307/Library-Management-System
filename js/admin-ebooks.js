// Admin E-Book Management and Upload logic (Member 4)
'use strict';

let ebookFilter = { search: '', status: 'all' };

document.addEventListener('DOMContentLoaded', () => {
  renderSidebar('ebooks');
  renderEbookCatalog();
  initCatalogFilters();
  initUploadPanel();
  initDropZone();
  initUploadForm();
});

/* ── Catalog Filters ──────────────────────────────────────────────── */
function initCatalogFilters() {
  document.getElementById('ebook-search').addEventListener('input', e => {
    ebookFilter.search = e.target.value.toLowerCase();
    renderEbookCatalog();
  });
  document.getElementById('ebook-status-filter').addEventListener('change', e => {
    ebookFilter.status = e.target.value;
    renderEbookCatalog();
  });
}

/* ── Catalog Table ────────────────────────────────────────────────── */
function renderEbookCatalog() {
  const tbody = document.getElementById('ebook-catalog-body');
  let books = getEbooks();

  if (ebookFilter.status !== 'all') books = books.filter(b => b.status === ebookFilter.status);
  if (ebookFilter.search) {
    books = books.filter(b =>
      b.title.toLowerCase().includes(ebookFilter.search) ||
      b.author.toLowerCase().includes(ebookFilter.search) ||
      (b.genre || '').toLowerCase().includes(ebookFilter.search)
    );
  }

  if (!books.length) {
    tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;color:var(--text-3);padding:2rem;">No e-books found.</td></tr>`;
    return;
  }

  tbody.innerHTML = books.map(b => `
    <tr>
      <td>
        <div style="width:36px;height:48px;border-radius:4px;background:${coverColor(b.genre)};display:flex;align-items:center;justify-content:center;font-size:1.1rem;" title="${escHtml(b.title)}">
          ${genreIcon(b.genre)}
        </div>
      </td>
      <td>
        <div style="font-weight:600;font-size:.88rem;">${escHtml(b.title)}</div>
        <div class="text-muted">${escHtml(b.author)}</div>
      </td>
      <td><span class="badge badge-gray">${b.genre || 'General'}</span></td>
      <td><span class="badge ${b.status === 'published' ? 'badge-green' : 'badge-amber'}">${b.status}</span></td>
      <td style="font-weight:600;">${b.downloads || 0}</td>
      <td>${b.copies || 1}</td>
      <td>${b.loan || 14}d</td>
      <td>
        <div style="display:flex;gap:.35rem;">
          ${b.status === 'draft'
            ? `<button class="btn btn-success btn-xs publish-btn" data-id="${b.id}">▶ Publish</button>`
            : `<button class="btn btn-ghost btn-xs unpublish-btn" data-id="${b.id}">⏸ Unpublish</button>`}
          <button class="btn btn-ghost btn-xs edit-btn" data-id="${b.id}">✏️ Edit</button>
          <button class="btn btn-danger btn-xs delete-btn" data-id="${b.id}">🗑</button>
        </div>
      </td>
    </tr>`).join('');

  // Publish
  tbody.querySelectorAll('.publish-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      updateEbook(btn.dataset.id, { status: 'published' });
      showToast('E-Book published.', 'success');
      logActivity({ icon: '💻', text: `E-Book published`, color: 'green' });
      renderEbookCatalog();
    });
  });

  // Unpublish
  tbody.querySelectorAll('.unpublish-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      updateEbook(btn.dataset.id, { status: 'draft' });
      showToast('E-Book moved to draft.', 'warning');
      renderEbookCatalog();
    });
  });

  // Edit — populate form
  tbody.querySelectorAll('.edit-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const book = getEbooks().find(b => b.id === btn.dataset.id);
      if (!book) return;
      showUploadPanel();
      document.getElementById('eb-title').value  = book.title;
      document.getElementById('eb-author').value = book.author;
      document.getElementById('eb-genre').value  = book.genre || 'Fiction';
      document.getElementById('eb-isbn').value   = book.isbn || '';
      document.getElementById('eb-copies').value = book.copies || 1;
      document.getElementById('eb-loan').value   = String(book.loan || 14);
      document.getElementById('eb-description').value = book.description || '';
      document.getElementById('eb-publish-toggle').checked = book.status === 'published';
      document.getElementById('upload-submit-btn').dataset.editId = book.id;
      document.getElementById('upload-submit-btn').textContent = '💾 Save Changes';
    });
  });

  // Delete
  tbody.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!confirm('Delete this e-book?')) return;
      deleteEbook(btn.dataset.id);
      showToast('E-Book deleted.', 'success');
      renderEbookCatalog();
    });
  });
}

/* ── Upload Panel Show/Hide ───────────────────────────────────────── */
function initUploadPanel() {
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
  document.getElementById('upload-submit-btn').dataset.editId = '';
  document.getElementById('upload-submit-btn').textContent = '📤 Upload & Publish';
}

/* ── Drag & Drop Zone ─────────────────────────────────────────────── */
function initDropZone() {
  const zone  = document.getElementById('drop-zone');
  const input = document.getElementById('ebook-file-input');

  document.getElementById('browse-link').addEventListener('click', () => input.click());

  input.addEventListener('change', () => {
    if (input.files[0]) handleFileSelect(input.files[0]);
  });

  zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('drag-over'); });
  zone.addEventListener('dragleave', ()  => zone.classList.remove('drag-over'));
  zone.addEventListener('drop', e => {
    e.preventDefault();
    zone.classList.remove('drag-over');
    if (e.dataTransfer.files[0]) handleFileSelect(e.dataTransfer.files[0]);
  });

  document.getElementById('remove-file-btn').addEventListener('click', () => {
    input.value = '';
    document.getElementById('file-preview').style.display = 'none';
  });
}

function handleFileSelect(file) {
  const allowed = ['application/pdf', 'application/epub+zip', ''];
  const extOk   = file.name.endsWith('.pdf') || file.name.endsWith('.epub');
  if (!extOk) { showToast('Only PDF and EPUB files are supported.', 'error'); return; }
  document.getElementById('file-name').textContent = `${file.name} (${(file.size / 1024).toFixed(1)} KB)`;
  document.getElementById('file-preview').style.display = 'block';
  // Auto-fill title from filename if empty
  const titleInput = document.getElementById('eb-title');
  if (!titleInput.value) {
    titleInput.value = file.name.replace(/\.(pdf|epub)$/i, '').replace(/[-_]/g, ' ');
  }
}

/* ── Upload / Edit Form Submit ────────────────────────────────────── */
function initUploadForm() {
  const form       = document.getElementById('ebook-upload-form');
  const submitBtn  = document.getElementById('upload-submit-btn');
  const draftBtn   = document.getElementById('save-draft-btn');
  const publishChk = document.getElementById('eb-publish-toggle');

  // Update button text based on toggle
  publishChk.addEventListener('change', () => {
    if (!submitBtn.dataset.editId) {
      submitBtn.textContent = publishChk.checked ? '📤 Upload & Publish' : '💾 Save as Draft';
    }
  });

  draftBtn.addEventListener('click', () => {
    publishChk.checked = false;
    form.requestSubmit();
  });

  form.addEventListener('submit', e => {
    e.preventDefault();

    const title  = document.getElementById('eb-title').value.trim();
    const author = document.getElementById('eb-author').value.trim();
    if (!title || !author) { showToast('Title and Author are required.', 'warning'); return; }

    const payload = {
      title,
      author,
      genre:       document.getElementById('eb-genre').value,
      isbn:        document.getElementById('eb-isbn').value.trim(),
      copies:      parseInt(document.getElementById('eb-copies').value, 10) || 1,
      loan:        parseInt(document.getElementById('eb-loan').value, 10) || 14,
      description: document.getElementById('eb-description').value.trim(),
      status:      publishChk.checked ? 'published' : 'draft',
    };

    const editId = submitBtn.dataset.editId;
    if (editId) {
      updateEbook(editId, payload);
      showToast(`"${title}" updated.`, 'success');
    } else {
      addEbook(payload);
      showToast(`"${title}" ${payload.status === 'published' ? 'published' : 'saved as draft'}.`, 'success');
    }

    hideUploadPanel();
    renderEbookCatalog();
  });
}

/* ── Helpers ─────────────────────────────────────────────────────── */
function coverColor(genre) {
  const map = { Fiction:'#dbeafe', 'Non-Fiction':'#dcfce7', Science:'#e0e7ff', History:'#fef3c7', Technology:'#f3e8ff', Biography:'#fce7f3', Children:'#fed7aa', Other:'#f1f5f9' };
  return map[genre] || '#f1f5f9';
}
function genreIcon(genre) {
  const map = { Fiction:'📖', 'Non-Fiction':'📝', Science:'🔬', History:'🏛️', Technology:'💡', Biography:'👤', Children:'🧸', Other:'📄' };
  return map[genre] || '📄';
}
function escHtml(str) {
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
