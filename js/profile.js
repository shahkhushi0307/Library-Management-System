// User Profile and Settings logic (Member 1)

const AVAILABLE_GENRES = [
  "Fiction",
  "Non-Fiction",
  "Sci-Fi & Fantasy",
  "History",
  "Technology",
  "Biography",
  "Art"
];

const NOTIF_SETTING_ROWS = [
  {
    key: "dueReminders",
    title: "Due Date Reminders",
    desc: "Get notified when checkout dates are approaching."
  },
  {
    key: "holdAvailability",
    title: "Hold Availability",
    desc: "Receive alert when a requested book is ready for pickup."
  },
  {
    key: "newArrivals",
    title: "New Arrivals",
    desc: "Stay updated on newly acquired catalog items in your preferred genres."
  }
];

document.addEventListener("DOMContentLoaded", () => {
  renderSharedShell("profile");

  const avatarEl = document.getElementById("profile-avatar");
  const displayNameEl = document.getElementById("profile-display-name");
  const displayEmailEl = document.getElementById("profile-display-email");
  const tierBadgeEl = document.getElementById("profile-tier-badge");
  const sinceEl = document.getElementById("profile-since");
  const finesEl = document.getElementById("profile-fines");

  const fullnameInput = document.getElementById("info-fullname");
  const emailInput = document.getElementById("info-email");
  const phoneInput = document.getElementById("info-phone");
  const addressInput = document.getElementById("info-address");
  const infoInputs = [fullnameInput, emailInput, phoneInput, addressInput];

  const editBtn = document.getElementById("edit-profile-btn");
  const cancelBtn = document.getElementById("cancel-edit-btn");
  const editActions = document.getElementById("profile-edit-actions");
  const personalForm = document.getElementById("personal-info-form");
  const signoutBtn = document.getElementById("signout-btn");

  function populateUser() {
    const user = BVStorage.getUser();
    avatarEl.textContent = getInitials(user.fullName);
    displayNameEl.textContent = user.fullName;
    displayEmailEl.textContent = user.email;
    tierBadgeEl.textContent = user.memberTier || "Premium Student";
    sinceEl.textContent = user.memberSince || "Sep 2024";
    finesEl.textContent = user.finesAccrued || "$0.00";

    fullnameInput.value = user.fullName || "";
    emailInput.value = user.email || "";
    phoneInput.value = user.phone || "";
    addressInput.value = user.address || "";
  }

  function setEditing(isEditing) {
    infoInputs.forEach((input) => {
      input.readOnly = !isEditing;
    });
    editActions.classList.toggle("visible", isEditing);
    editBtn.textContent = isEditing ? "Editing Profile..." : "Edit Profile";
    editBtn.disabled = isEditing;
    if (isEditing) {
      fullnameInput.focus();
    }
  }

  populateUser();

  editBtn.addEventListener("click", () => setEditing(true));

  cancelBtn.addEventListener("click", () => {
    populateUser();
    setEditing(false);
  });

  personalForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const fullName = fullnameInput.value.trim();
    const email = emailInput.value.trim();
    const phone = phoneInput.value.trim();
    const address = addressInput.value.trim();

    if (!fullName || !email) {
      showToast("Full Name and Email Address are required.");
      return;
    }

    BVStorage.saveUser({ fullName, email, phone, address });
    populateUser();
    renderSharedShell("profile");
    setEditing(false);
    showToast("Profile updated");
  });

  signoutBtn.addEventListener("click", () => {
    BVStorage.clearSession();
    showToast("Signed out");
    setTimeout(() => {
      window.location.href = "auth.html";
    }, 350);
  });

  // Reading Preferences chips
  const chipsContainer = document.getElementById("genre-chips");
  function renderGenres() {
    const selected = new Set(BVStorage.getPreferences());
    chipsContainer.innerHTML = AVAILABLE_GENRES.map((genre) => {
      const isSelected = selected.has(genre);
      return `<button type="button" class="bv-chip ${isSelected ? "selected" : ""}" data-genre="${genre}" aria-pressed="${isSelected}">${genre}</button>`;
    }).join("");

    chipsContainer.querySelectorAll(".bv-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        const genre = chip.dataset.genre;
        const current = new Set(BVStorage.getPreferences());
        if (current.has(genre)) {
          current.delete(genre);
        } else {
          current.add(genre);
        }
        BVStorage.savePreferences(Array.from(current));
        renderGenres();
        showToast("Reading preferences saved");
      });
    });
  }
  renderGenres();

  // Notification Settings toggles
  const notifListEl = document.getElementById("notif-settings-list");
  function renderNotifSettings() {
    const settings = BVStorage.getNotifSettings();
    notifListEl.innerHTML = NOTIF_SETTING_ROWS.map((row) => {
      const state = settings[row.key] || { email: false, push: false };
      return `
        <div class="bv-notif-setting-row">
          <div>
            <div class="bv-notif-setting-title">${row.title}</div>
            <div class="bv-notif-setting-desc">${row.desc}</div>
          </div>
          <div class="bv-toggle-group">
            <label class="bv-toggle-item">
              <span>Email</span>
              <span class="bv-switch">
                <input type="checkbox" data-setting="${row.key}" data-channel="email" ${state.email ? "checked" : ""} />
                <span class="bv-slider"></span>
              </span>
            </label>
            <label class="bv-toggle-item">
              <span>Push</span>
              <span class="bv-switch">
                <input type="checkbox" data-setting="${row.key}" data-channel="push" ${state.push ? "checked" : ""} />
                <span class="bv-slider"></span>
              </span>
            </label>
          </div>
        </div>
      `;
    }).join("");

    notifListEl.querySelectorAll('input[type="checkbox"]').forEach((toggle) => {
      toggle.addEventListener("change", () => {
        const { setting, channel } = toggle.dataset;
        const current = BVStorage.getNotifSettings();
        current[setting] = {
          ...(current[setting] || { email: false, push: false }),
          [channel]: toggle.checked
        };
        BVStorage.saveNotifSettings(current);
        showToast("Notification settings updated");
      });
    });
  }
  renderNotifSettings();
});
