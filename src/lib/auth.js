const SESSION_KEY = "ar-admin-session";
const DEFAULT_PASSWORD = "gohel";

function adminPassword() {
  return import.meta.env.VITE_ADMIN_PASSWORD || DEFAULT_PASSWORD;
}

export function isAdminSession() {
  try {
    return sessionStorage.getItem(SESSION_KEY) === "ok";
  } catch {
    return false;
  }
}

export function loginAdmin(password) {
  if (password !== adminPassword()) return false;
  try {
    sessionStorage.setItem(SESSION_KEY, "ok");
  } catch {
    return false;
  }
  return true;
}

export function logoutAdmin() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore storage failures and treat the session as closed.
  }
}
