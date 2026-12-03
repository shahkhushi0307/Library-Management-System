// Application entry point
document.addEventListener('DOMContentLoaded', () => {
  // Admin dashboard page — render sidebar
  if (document.getElementById('admin-sidebar') && window.location.pathname.includes('admin-dashboard')) {
    if (typeof renderSidebar === 'function') renderSidebar('dashboard');
  }
});
