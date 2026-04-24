const loginForm = document.getElementById("login-form");
const authMessage = document.getElementById("auth-message");
const googleButton = document.getElementById("google-login");
const tabs = Array.from(document.querySelectorAll(".tab"));

let authMode = "user";

redirectIfAuthenticated();

tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    authMode = tab.dataset.mode;
    tabs.forEach((item) => item.classList.toggle("active", item === tab));
    hideMessage(authMessage);
  });
});

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  hideMessage(authMessage);

  const formData = new FormData(loginForm);
  const payload = {
    email: formData.get("email"),
    password: formData.get("password")
  };

  try {
    const endpoint = authMode === "admin" ? "/api/auth/admin/login" : "/api/auth/login";
    const response = await apiRequest(endpoint, {
      method: "POST",
      body: JSON.stringify(payload)
    });

    setSession(response.token, response.user);
    window.location.href = response.user.role === "admin" ? "/pages/admin.html" : "/pages/dashboard.html";
  } catch (error) {
    showMessage(authMessage, error.message, true);
  }
});

googleButton.addEventListener("click", () => {
  showMessage(
    authMessage,
    "Google OAuth is included as a placeholder. Hook your preferred provider here later."
  );
});
