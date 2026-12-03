// Sign Up, Sign In, and Forgot Password logic (Member 1)

document.addEventListener("DOMContentLoaded", () => {
  // Inject BookVault icons
  const signupIcon = document.getElementById("brand-icon-signup");
  const signinIcon = document.getElementById("brand-icon-signin");
  if (signupIcon) signupIcon.innerHTML = BVIcons.bookLogo;
  if (signinIcon) signinIcon.innerHTML = BVIcons.bookLogo;

  // Password visibility toggles
  document.querySelectorAll("[data-toggle-password]").forEach((btn) => {
    btn.innerHTML = BVIcons.eye;
    btn.addEventListener("click", () => {
      const input = document.getElementById(btn.dataset.togglePassword);
      if (!input) return;
      const isPassword = input.type === "password";
      input.type = isPassword ? "text" : "password";
      btn.innerHTML = isPassword ? BVIcons.eyeOff : BVIcons.eye;
    });
  });

  // Password strength meter (Sign Up)
  const signupPass = document.getElementById("signup-password");
  const strengthWrap = document.getElementById("password-strength-wrap");
  const strengthLabel = document.getElementById("password-strength-label");

  function evaluateStrength(value) {
    let score = 0;
    if (value.length >= 8) score++;
    if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score++;
    if (/\d/.test(value)) score++;
    if (/[^A-Za-z0-9]/.test(value) || value.length >= 12) score++;
    return Math.min(4, score);
  }

  function updateStrengthUI(val) {
    if (!strengthWrap || !strengthLabel) return;
    strengthWrap.classList.remove("bv-strength-1", "bv-strength-2", "bv-strength-3", "bv-strength-4");
    if (!val) {
      strengthLabel.textContent = "Enter at least 8 characters";
      strengthLabel.style.color = "var(--bv-text-muted)";
      return;
    }
    const level = Math.max(1, evaluateStrength(val));
    strengthWrap.classList.add(`bv-strength-${level}`);
    const labels = {
      1: { text: "Weak password", color: "var(--bv-danger)" },
      2: { text: "Fair password", color: "var(--bv-warning)" },
      3: { text: "Good password", color: "var(--bv-primary)" },
      4: { text: "Strong password", color: "var(--bv-success)" }
    };
    strengthLabel.textContent = labels[level].text;
    strengthLabel.style.color = labels[level].color;
  }

  if (signupPass) {
    signupPass.addEventListener("input", () => updateStrengthUI(signupPass.value));
  }

  // Highlight card switcher links
  function highlightCard(cardId) {
    document.querySelectorAll(".bv-auth-card").forEach((c) => c.classList.remove("is-highlighted"));
    const target = document.getElementById(cardId);
    if (target) {
      target.classList.add("is-highlighted");
      const firstInput = target.querySelector("input");
      if (firstInput) firstInput.focus();
    }
  }

  const focusSignin = document.getElementById("focus-signin-link");
  const focusSignup = document.getElementById("focus-signup-link");
  if (focusSignin) {
    focusSignin.addEventListener("click", (e) => {
      e.preventDefault();
      highlightCard("signin-card");
    });
  }
  if (focusSignup) {
    focusSignup.addEventListener("click", (e) => {
      e.preventDefault();
      highlightCard("signup-card");
    });
  }

  function setFeedback(el, type, message) {
    if (!el) return;
    el.className = `bv-form-feedback ${type}`;
    el.textContent = message;
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  // Sign Up submit
  const signupForm = document.getElementById("signup-form");
  if (signupForm) {
    signupForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const feedback = document.getElementById("signup-feedback");
      const fullName = document.getElementById("signup-name").value.trim();
      const email = document.getElementById("signup-email").value.trim();
      const password = document.getElementById("signup-password").value;
      const confirm = document.getElementById("signup-confirm").value;
      const agreed = document.getElementById("signup-terms").checked;

      if (!fullName) return setFeedback(feedback, "error", "Please enter your full name.");
      if (!isValidEmail(email)) return setFeedback(feedback, "error", "Please enter a valid email address.");
      if (password.length < 8) return setFeedback(feedback, "error", "Password must be at least 8 characters.");
      if (password !== confirm) return setFeedback(feedback, "error", "Passwords do not match.");
      if (!agreed) return setFeedback(feedback, "error", "Please accept the Terms of Service & Privacy Policy.");

      const role = email.toLowerCase().includes("admin") ? "admin" : "patron";
      BVStorage.saveUser({ fullName, email, role, memberSince: "Dec 2026" });
      BVStorage.setSession({ isAuthenticated: true, role, email, rememberMe: true });

      setFeedback(feedback, "success", "Account created! Redirecting to your profile...");
      showToast(`Welcome to BookVault, ${fullName}!`);
      setTimeout(() => {
        window.location.href = role === "admin" ? "admin-dashboard.html" : "profile.html";
      }, 650);
    });
  }

  // Sign In submit
  const signinForm = document.getElementById("signin-form");
  if (signinForm) {
    signinForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const feedback = document.getElementById("signin-feedback");
      const email = document.getElementById("signin-email").value.trim();
      const password = document.getElementById("signin-password").value;
      const rememberMe = document.getElementById("signin-remember").checked;

      if (!isValidEmail(email)) return setFeedback(feedback, "error", "Please enter a valid email address.");
      if (!password) return setFeedback(feedback, "error", "Please enter your password.");

      const role = email.toLowerCase().includes("admin") ? "admin" : "patron";
      const existing = BVStorage.getUser();
      if (existing.email.toLowerCase() !== email.toLowerCase()) {
        const guessedName = email.split("@")[0].replace(/[._-]+/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());
        BVStorage.saveUser({ fullName: guessedName, email, role });
      } else {
        BVStorage.saveUser({ role });
      }
      BVStorage.setSession({ isAuthenticated: true, role, email, rememberMe });

      setFeedback(feedback, "success", `Signed in as ${email}. Redirecting...`);
      showToast("Signed in successfully");
      setTimeout(() => {
        window.location.href = role === "admin" ? "admin-dashboard.html" : "profile.html";
      }, 650);
    });
  }

  // OAuth quick sign-in buttons
  document.querySelectorAll("[data-oauth]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const provider = btn.dataset.oauth;
      const user = BVStorage.getUser();
      BVStorage.setSession({
        isAuthenticated: true,
        role: "patron",
        email: user.email,
        rememberMe: true,
        provider
      });
      showToast(`Signed in with ${provider}`);
      setTimeout(() => {
        window.location.href = "profile.html";
      }, 500);
    });
  });

  // Forgot Password submit
  const forgotForm = document.getElementById("forgot-form");
  if (forgotForm) {
    forgotForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const feedback = document.getElementById("forgot-feedback");
      const email = document.getElementById("forgot-email").value.trim();
      if (!isValidEmail(email)) {
        return setFeedback(feedback, "error", "Please enter a valid email address.");
      }
      setFeedback(
        feedback,
        "success",
        `Password reset link sent to ${email}. Please check your inbox.`
      );
      showToast("Reset link sent");
    });
  }
});
