// Notifications Center logic (Member 1)

const NOTIF_TABS = [
  { id: "all", label: "All" },
  { id: "due", label: "Due Dates" },
  { id: "holds", label: "Holds" },
  { id: "system", label: "System" }
];

const NOTIF_TONE_ICONS = {
  warning: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="15" x2="9" y1="9" y2="15"/><line x1="9" x2="15" y1="9" y2="15"/></svg>`,
  success: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`,
  info: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>`,
  danger: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" x2="12" y1="9" y2="13"/><line x1="12" x2="12.01" y1="17" y2="17"/></svg>`
};

document.addEventListener("DOMContentLoaded", () => {
  let activeTab = "all";

  const unreadBadgeEl = document.getElementById("unread-badge");
  const markAllBtn = document.getElementById("mark-all-read-btn");
  const tabsEl = document.getElementById("notif-tabs");
  const listEl = document.getElementById("notif-list");

  function render() {
    renderSharedShell("notifications");

    const notifications = BVStorage.getNotifications();
    const unreadCount = notifications.filter((n) => n.unread).length;

    unreadBadgeEl.textContent = `${unreadCount} Unread`;
    unreadBadgeEl.style.display = unreadCount > 0 ? "inline-flex" : "none";
    markAllBtn.disabled = unreadCount === 0;
    markAllBtn.style.opacity = unreadCount === 0 ? "0.5" : "1";

    // Tabs with category counts
    tabsEl.innerHTML = NOTIF_TABS.map((tab) => {
      const count =
        tab.id === "all"
          ? notifications.length
          : notifications.filter((n) => n.category === tab.id).length;
      return `
        <button
          type="button"
          class="bv-tab-btn ${activeTab === tab.id ? "active" : ""}"
          role="tab"
          aria-selected="${activeTab === tab.id}"
          data-tab="${tab.id}"
        >
          <span>${tab.label}</span>
          <span class="bv-tab-count">${count}</span>
        </button>
      `;
    }).join("");

    tabsEl.querySelectorAll(".bv-tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTab = btn.dataset.tab;
        render();
      });
    });

    // Filtered list
    const filtered =
      activeTab === "all"
        ? notifications
        : notifications.filter((n) => n.category === activeTab);

    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="bv-empty-state">No notifications in this category.</div>`;
      return;
    }

    listEl.innerHTML = filtered
      .map(
        (item) => `
          <article class="bv-notif-card ${item.unread ? "unread" : ""}" data-id="${item.id}" tabindex="0">
            <div class="bv-notif-icon ${item.tone}">
              ${NOTIF_TONE_ICONS[item.tone] || NOTIF_TONE_ICONS.info}
            </div>
            <div class="bv-notif-content">
              <div class="bv-notif-item-title">${item.title}</div>
              <div class="bv-notif-item-msg">${item.message}</div>
            </div>
            <div class="bv-notif-meta">
              <span class="bv-notif-time">${item.time}</span>
              ${item.unread ? '<span class="bv-unread-dot" aria-label="Unread"></span>' : ""}
            </div>
          </article>
        `
      )
      .join("");

    listEl.querySelectorAll(".bv-notif-card").forEach((card) => {
      const markRead = () => {
        const id = card.dataset.id;
        const current = BVStorage.getNotifications();
        const target = current.find((n) => n.id === id);
        if (target && target.unread) {
          target.unread = false;
          BVStorage.saveNotifications(current);
          render();
        }
      };
      card.addEventListener("click", markRead);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          markRead();
        }
      });
    });
  }

  markAllBtn.addEventListener("click", () => {
    const updated = BVStorage.getNotifications().map((n) => ({ ...n, unread: false }));
    BVStorage.saveNotifications(updated);
    showToast("All notifications marked as read");
    render();
  });

  render();
});
