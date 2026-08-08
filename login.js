const loginMessage = document.getElementById("loginMessage");
const adminEmailInput = document.getElementById("adminEmail");
const adminPasswordInput = document.getElementById("adminPassword");
const loginBtn = document.getElementById("loginBtn");

function showMessage(message, type = "error", autoHide = true) {
  loginMessage.textContent = message;
  loginMessage.className = "admin-message show " + type;
  if (autoHide) {
    window.clearTimeout(showMessage.timeoutId);
    showMessage.timeoutId = window.setTimeout(() => {
      loginMessage.className = "admin-message";
      loginMessage.textContent = "";
    }, 4000);
  }
}

async function loginAdmin() {
  const email = adminEmailInput.value.trim().toLowerCase();
  const password = adminPasswordInput.value;
  if (!email || !password) {
    showMessage("Ingresa tu correo y contraseña.", "error", false);
    return;
  }
  const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
  if (error) {
    console.error("Error de autenticación Supabase:", error);
    const errorMessages = {
      invalid_credentials: "Correo o contraseña incorrectos.",
      email_not_confirmed: "El correo todavía no está confirmado en Supabase.",
      user_not_found: "No existe un usuario con ese correo en este proyecto de Supabase.",
    };
    showMessage(errorMessages[error.code] || `No se pudo iniciar sesión: ${error.message}`, "error", false);
    return;
  }
  sessionStorage.setItem("adminAuthenticated", "true");
  window.location.href = "admin.html";
}

loginBtn.addEventListener("click", loginAdmin);
adminPasswordInput.addEventListener("keypress", (event) => {
  if (event.key === "Enter") {
    loginAdmin();
  }
});
