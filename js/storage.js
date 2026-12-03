// Shared localStorage state, session helper, and shared UI shell (Member 1)

const BV_STORAGE_KEYS = {
  USER: "bookvault_user",
  SESSION: "bookvault_session",
  PREFERENCES: "bookvault_preferences",
  NOTIF_SETTINGS: "bookvault_notif_settings",
  NOTIFICATIONS: "bookvault_notifications"
};

const BV_DEFAULTS = {
  user: {
    fullName: "Khushi Shah",
    email: "khushi.shah@bookvault.io",
    phone: "+1 (555) 019-3245",
    address: "842 Library Way, Chicago, IL",
    memberTier: "Premium Student",
    memberSince: "Sep 2024",
    finesAccrued: "$0.00",
    role: "patron"
  },
  preferences: ["Fiction", "Non-Fiction", "Sci-Fi & Fantasy", "Technology"],
  notifSettings: {
    dueReminders: { email: true, push: true },
    holdAvailability: { email: true, push: false },
    newArrivals: { email: false, push: false }
  },
  notifications: [
    {
      id: "n1",
      category: "due",
      title: "Book Due Tomorrow",
      message: "The Book 'The Midnight Library' is due tomorrow on May 10, 2026. Please renew or return.",
      time: "2 hours ago",
      unread: true,
      tone: "warning"
    },
    {
      id: "n2",
      category: "holds",
      title: "Hold Available",
      message: "Your hold request for 'Atomic Habits' is now available at the central pickup vault.",
      time: "5 hours ago",
      unread: true,
      tone: "success"
    },
    {
      id: "n3",
      category: "system",
      title: "New Arrival in Fiction",
      message: "A new best-seller has been added to our catalog. Read 'Empire of Pain' now.",
      time: "1 day ago",
      unread: true,
      tone: "info"
    },
    {
      id: "n4",
      category: "due",
      title: "Overdue Notice",
      message: "URGENT: Your loan of 'Crying in H Mart' is overdue. Fines may accrue soon.",
      time: "3 days ago",
      unread: false,
      tone: "danger"
    },
    {
      id: "n5",
      category: "system",
      title: "Monthly Reading Summary Ready",
      message: "You finished 3 books and read 640 pages last month. View your reading stats in My Library.",
      time: "5 days ago",
      unread: false,
      tone: "info"
    },
    {
      id: "n6",
      category: "system",
      title: "Premium Membership Renewed",
      message: "Your BookVault Premium Student access has been extended through December 2026.",
      time: "1 week ago",
      unread: false,
      tone: "info"
    },
    {
      id: "n7",
      category: "system",
      title: "E-Book Reader Updated",
      message: "Sepia and Dark reading themes now sync automatically across your browser sessions.",
      time: "2 weeks ago",
      unread: false,
      tone: "info"
    },
    {
      id: "n8",
      category: "system",
      title: "Weekend Maintenance Complete",
      message: "Digital catalog indexing and barcode scanning services are operating normally.",
      time: "3 weeks ago",
      unread: false,
      tone: "info"
    }
  ]
};

const BVStorage = {
  read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : structuredClone(fallback);
    } catch {
      return structuredClone(fallback);
    }
  },

  write(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
    return value;
  },

  getUser() {
    const user = this.read(BV_STORAGE_KEYS.USER, BV_DEFAULTS.user);
    if (user.email === "sarah.jenkins@bookvault.io") {
      const updated = {
        ...user,
        fullName: "Khushi Shah",
        email: "khushi.shah@bookvault.io"
      };
      return this.write(BV_STORAGE_KEYS.USER, updated);
    }
    return user;
  },

  saveUser(partial) {
    const updated = { ...this.getUser(), ...partial };
    return this.write(BV_STORAGE_KEYS.USER, updated);
  },

  getSession() {
    return this.read(BV_STORAGE_KEYS.SESSION, {
      isAuthenticated: true,
      role: "patron",
      email: BV_DEFAULTS.user.email,
      rememberMe: true
    });
  },

  setSession(session) {
    return this.write(BV_STORAGE_KEYS.SESSION, session);
  },

  clearSession() {
    localStorage.removeItem(BV_STORAGE_KEYS.SESSION);
  },

  getPreferences() {
    return this.read(BV_STORAGE_KEYS.PREFERENCES, BV_DEFAULTS.preferences);
  },

  savePreferences(genres) {
    return this.write(BV_STORAGE_KEYS.PREFERENCES, genres);
  },

  getNotifSettings() {
    return this.read(BV_STORAGE_KEYS.NOTIF_SETTINGS, BV_DEFAULTS.notifSettings);
  },

  saveNotifSettings(settings) {
    return this.write(BV_STORAGE_KEYS.NOTIF_SETTINGS, settings);
  },

  getNotifications() {
    return this.read(BV_STORAGE_KEYS.NOTIFICATIONS, BV_DEFAULTS.notifications);
  },

  saveNotifications(list) {
    return this.write(BV_STORAGE_KEYS.NOTIFICATIONS, list);
  },

  getUnreadCount() {
    return this.getNotifications().filter((item) => item.unread).length;
  }
};

const BVIcons = {
  bookLogo: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>`,
  search: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`,
  bell: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>`,
  home: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`,
  ebooks: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>`,
  library: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/></svg>`,
  user: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
  eye: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`,
  eyeOff: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/></svg>`
};

function getInitials(name) {
  return String(name || "U")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

function showToast(message) {
  let toast = document.getElementById("bv-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "bv-toast";
    toast.className = "bv-toast";
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    toast.classList.remove("visible");
  }, 2800);
}

function renderSharedShell(activePage) {
  const inPagesDir = window.location.pathname.includes("/pages/");
  const prefix = inPagesDir ? "" : "pages/";
  const rootPrefix = inPagesDir ? "../" : "";

  const user = BVStorage.getUser();
  const unreadCount = BVStorage.getUnreadCount();

  const navbarEl = document.getElementById("navbar");
  if (navbarEl) {
    navbarEl.className = "bv-navbar";
    navbarEl.innerHTML = `
      <div class="bv-navbar-inner">
        <a class="bv-brand" href="${rootPrefix}index.html">
          <span class="bv-brand-icon">${BVIcons.bookLogo}</span>
          <span>BookVault</span>
        </a>

        <form class="bv-search-box" id="bv-global-search-form" role="search">
          ${BVIcons.search}
          <input
            type="search"
            class="bv-search-input"
            id="bv-global-search-input"
            placeholder="Search books, authors, ISBNs..."
            aria-label="Search books, authors, ISBNs"
          />
        </form>

        <nav class="bv-nav-links" aria-label="Primary">
          <a class="bv-nav-link ${activePage === "home" ? "active" : ""}" href="${rootPrefix}index.html">Home</a>
          <a class="bv-nav-link ${activePage === "catalog" ? "active" : ""}" href="${prefix}catalog.html">Catalog</a>
          <a class="bv-nav-link ${activePage === "ebooks" ? "active" : ""}" href="${prefix}ebooks.html">E-Books</a>
          <a class="bv-nav-link ${activePage === "library" ? "active" : ""}" href="${prefix}my-library.html">My Library</a>
        </nav>

        <div class="bv-nav-actions">
          <a
            class="bv-icon-btn ${activePage === "notifications" ? "active" : ""}"
            href="${prefix}notifications.html"
            aria-label="Notifications (${unreadCount} unread)"
            title="Notifications"
          >
            ${BVIcons.bell}
            ${unreadCount > 0 ? '<span class="bv-notif-dot" aria-hidden="true"></span>' : ""}
          </a>
          <a
            class="bv-avatar-btn ${activePage === "profile" ? "active" : ""}"
            href="${prefix}profile.html"
            aria-label="User profile"
            title="${user.fullName}"
          >${getInitials(user.fullName)}</a>
        </div>
      </div>
    `;

    const searchForm = document.getElementById("bv-global-search-form");
    if (searchForm) {
      searchForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const query = document.getElementById("bv-global-search-input").value.trim();
        const target = `${prefix}catalog.html${query ? `?q=${encodeURIComponent(query)}` : ""}`;
        window.location.href = target;
      });
    }
  }

  const footerEl = document.getElementById("footer");
  if (footerEl) {
    footerEl.className = "bv-footer";
    footerEl.innerHTML = `
      <div class="bv-footer-inner">
        <div class="bv-footer-grid">
          <div>
            <a class="bv-brand bv-footer-brand" href="${rootPrefix}index.html">
              <span class="bv-brand-icon">${BVIcons.bookLogo}</span>
              <span>BookVault</span>
            </a>
            <p class="bv-footer-desc">
              A modern, professional SaaS ecosystem for physical library tracking, catalog indexing, and elegant digital lending services.
            </p>
          </div>
          <div>
            <h3 class="bv-footer-heading">Explore</h3>
            <ul class="bv-footer-list">
              <li><a href="${prefix}catalog.html">Digital Catalog</a></li>
              <li><a href="${prefix}catalog.html">New Releases</a></li>
              <li><a href="${prefix}ebooks.html">Research Papers</a></li>
            </ul>
          </div>
          <div>
            <h3 class="bv-footer-heading">Services</h3>
            <ul class="bv-footer-list">
              <li><a href="${prefix}ebooks.html">E-Book Lending</a></li>
              <li><a href="${prefix}my-library.html">Mobile App</a></li>
              <li><a href="${prefix}auth.html">Account Access</a></li>
            </ul>
          </div>
          <div>
            <h3 class="bv-footer-heading">Contact</h3>
            <ul class="bv-footer-list">
              <li><a href="mailto:support@bookvault.io">support@bookvault.io</a></li>
              <li>+1 (800) 555-0199</li>
              <li>Chicago, IL, USA</li>
            </ul>
          </div>
        </div>
        <div class="bv-footer-bottom">
          <span>&copy; 2026 BookVault Inc. All rights reserved.</span>
          <div class="bv-footer-legal">
            <a href="${prefix}auth.html">Terms of Service</a>
            <span>&bull;</span>
            <a href="${prefix}auth.html">Privacy Policy</a>
          </div>
        </div>
      </div>
    `;
  }

  if (!document.getElementById("bv-mobile-nav")) {
    const mobileNav = document.createElement("nav");
    mobileNav.id = "bv-mobile-nav";
    mobileNav.className = "bv-mobile-nav";
    mobileNav.setAttribute("aria-label", "Mobile navigation");
    mobileNav.innerHTML = `
      <a class="bv-mobile-nav-item ${activePage === "home" ? "active" : ""}" href="${rootPrefix}index.html">${BVIcons.home}<span>Home</span></a>
      <a class="bv-mobile-nav-item ${activePage === "catalog" ? "active" : ""}" href="${prefix}catalog.html">${BVIcons.search}<span>Catalog</span></a>
      <a class="bv-mobile-nav-item ${activePage === "ebooks" ? "active" : ""}" href="${prefix}ebooks.html">${BVIcons.ebooks}<span>E-Books</span></a>
      <a class="bv-mobile-nav-item ${activePage === "library" ? "active" : ""}" href="${prefix}my-library.html">${BVIcons.library}<span>My Library</span></a>
      <a class="bv-mobile-nav-item ${activePage === "profile" ? "active" : ""}" href="${prefix}profile.html">${BVIcons.user}<span>Profile</span></a>
    `;
    document.body.appendChild(mobileNav);
  }
}
