import axios from "axios";

export const api = axios.create({
  withCredentials: true,
  headers: { "Cache-Control": "no-store" },
});

export const publicApi = axios.create({
  headers: { "Cache-Control": "no-store" },
});

export function apiErrorMessage(error, fallback = "Request failed.") {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data;
    if (data && typeof data === "object" && typeof data.error === "string") {
      return data.error;
    }
    if (!error.response) return "Could not reach the server.";
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function isUnauthorized(error) {
  return axios.isAxiosError(error) && error.response?.status === 401;
}
