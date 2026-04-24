const showMessage = (element, message, isError = false) => {
  if (!element) return;

  element.textContent = message;
  element.classList.remove("hidden", "error");

  if (isError) {
    element.classList.add("error");
  }
};

const hideMessage = (element) => {
  if (!element) return;

  element.textContent = "";
  element.classList.add("hidden");
  element.classList.remove("error");
};

const pagePath = window.location.pathname;

const renderNav = () => {
  const navRoot = document.getElementById("app-nav");
  const user = getStoredUser();

  if (!navRoot || !user) {
    return;
  }

  const links = [
    { href: "/pages/dashboard.html", label: "Dashboard", visible: user.role === "user" },
    { href: "/pages/profile.html", label: "Profile", visible: user.role === "user" },
    { href: "/pages/admin.html", label: "Admin Panel", visible: user.role === "admin" }
  ].filter((link) => link.visible);

  navRoot.className = "app-header";
  navRoot.innerHTML = `
    <nav class="top-nav">
      <div>
        <a class="brand" href="${user.role === "admin" ? "/pages/admin.html" : "/pages/dashboard.html"}">DSA Geek</a>
      </div>
      <div class="nav-links">
        ${links
          .map(
            (link) => `
              <a class="nav-link ${pagePath === link.href ? "active" : ""}" href="${link.href}">
                ${link.label}
              </a>
            `
          )
          .join("")}
        <span class="badge">${user.name}</span>
        <button id="logout-btn" class="btn btn-secondary btn-small" type="button">Logout</button>
      </div>
    </nav>
  `;

  document.getElementById("logout-btn").addEventListener("click", () => {
    clearSession();
    window.location.href = "/";
  });
};

const redirectIfAuthenticated = () => {
  const user = getStoredUser();
  const token = getToken();

  if (!user || !token) {
    return;
  }

  window.location.href = user.role === "admin" ? "/pages/admin.html" : "/pages/dashboard.html";
};

const requireAuth = async (role = null) => {
  const token = getToken();
  const user = getStoredUser();

  if (!token || !user) {
    window.location.href = "/";
    return null;
  }

  try {
    const response = await apiRequest("/api/auth/me");
    localStorage.setItem(API.userKey, JSON.stringify(response.user));

    if (role && response.user.role !== role) {
      window.location.href = response.user.role === "admin" ? "/pages/admin.html" : "/pages/dashboard.html";
      return null;
    }

    renderNav();
    return response.user;
  } catch (error) {
    clearSession();
    window.location.href = "/";
    return null;
  }
};

const getQueryParam = (key) => new URLSearchParams(window.location.search).get(key);

const formatDifficulty = (difficulty) =>
  difficulty.charAt(0).toUpperCase() + difficulty.slice(1).toLowerCase();

const escapeHtml = (value = "") =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
