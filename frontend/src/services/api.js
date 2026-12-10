import axios from "axios";

export function resolveApiBaseUrl(configuredUrl, developmentFallback) {
  const apiUrl = configuredUrl?.trim();
  if (apiUrl) return apiUrl.replace(/\/+$/, "");
  if (developmentFallback) return developmentFallback.replace(/\/+$/, "");
  throw new Error("VITE_API_URL must be configured for production builds.");
}

const API_URL = resolveApiBaseUrl(
  import.meta.env.VITE_API_URL,
  import.meta.env.DEV ? "http://127.0.0.1:8000" : undefined,
);

const api = axios.create({
  baseURL: API_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("librachat_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const detail = error.response?.data?.detail;
    if (error.response?.status === 401) {
      localStorage.removeItem("librachat_token");
      window.dispatchEvent(new Event("librachat:unauthorized"));
    }
    if (typeof detail === "string") {
      error.message = detail;
    } else if (Array.isArray(detail)) {
      error.message = detail
        .map((item) => {
          if (typeof item === "string") return item;
          if (typeof item?.msg !== "string") return "";
          const field = Array.isArray(item.loc) ? item.loc.at(-1) : null;
          return field ? `${field}: ${item.msg}` : item.msg;
        })
        .filter(Boolean)
        .join("; ") || "Request validation failed.";
    }
    return Promise.reject(error);
  },
);

export default api;
