import { api, apiErrorMessage } from "./client.js";

export async function isAdminSession() {
  try {
    await api.get("/api/admin/session");
    return true;
  } catch {
    return false;
  }
}

export async function loginAdmin(password) {
  try {
    await api.post("/api/admin/login", { password });
    return true;
  } catch (error) {
    throw new Error(apiErrorMessage(error, "Wrong password."));
  }
}

export async function logoutAdmin() {
  try {
    await api.post("/api/admin/logout");
  } catch {
    // Ignore network failures and treat the session as closed.
  }
}
