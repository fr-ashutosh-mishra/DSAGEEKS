const signupForm = document.getElementById("signup-form");
const signupMessage = document.getElementById("signup-message");

redirectIfAuthenticated();

signupForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  hideMessage(signupMessage);

  const formData = new FormData(signupForm);

  try {
    const response = await apiRequest("/api/auth/signup", {
      method: "POST",
      body: JSON.stringify({
        name: formData.get("name"),
        email: formData.get("email"),
        password: formData.get("password")
      })
    });

    setSession(response.token, response.user);
    window.location.href = "/pages/dashboard.html";
  } catch (error) {
    showMessage(signupMessage, error.message, true);
  }
});
