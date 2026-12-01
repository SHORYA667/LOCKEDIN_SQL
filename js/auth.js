const API_URL = "https://lockedin-sql.onrender.com/api/auth";

let mode = "login";

const form = document.getElementById("authForm");
const tabs = document.querySelectorAll(".tab");
const confirmWrap = document.getElementById("p2wrap");
const confirmInput = document.getElementById("p2");
const authButton = document.getElementById("authBtn");
const authMessage = document.getElementById("authMsg");

function setMode(newMode) {
  mode = newMode;

  tabs.forEach((tab) => {
    tab.classList.toggle("on", tab.dataset.mode === mode);
  });

  confirmWrap.hidden = mode !== "register";
  confirmInput.required = mode === "register";

  authButton.textContent = mode === "register" ? "Create account" : "Log in";

  authMessage.textContent = "";
}

// Attach tab events
tabs.forEach((tab) => {
  tab.addEventListener("click", function (event) {
    event.preventDefault();
    setMode(this.dataset.mode);
  });
});

// Default login state
setMode("login");

async function authenticate(endpoint, username, password) {
  const response = await fetch(`${API_URL}/${endpoint}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      username: username,
      password: password,
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Authentication failed");
  }

  return data;
}

form.addEventListener("submit", async function (event) {
  event.preventDefault();

  const username = document.getElementById("u").value.trim();
  const password = document.getElementById("p").value;

  if (mode === "register") {
    if (password !== confirmInput.value) {
      authMessage.textContent = "Passwords do not match.";
      return;
    }
  }

  authButton.disabled = true;
  authMessage.textContent = "";

  try {
    const endpoint = mode === "register" ? "register" : "login";

    const data = await authenticate(endpoint, username, password);

    localStorage.setItem("lockedin_token", data.token);
    localStorage.setItem("lockedin_session", JSON.stringify(data.user));

    window.location.replace("dashboard.html");
  } catch (error) {
    authMessage.textContent = error.message;
  } finally {
    authButton.disabled = false;

    authButton.textContent = mode === "register" ? "Create account" : "Log in";
  }
});
