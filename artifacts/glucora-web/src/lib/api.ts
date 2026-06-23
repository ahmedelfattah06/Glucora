import axios from "axios";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export const api = axios.create({ baseURL: `${BASE}/api` });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("glucora_token");
  if (token) config.headers["Authorization"] = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("glucora_token");
      window.location.href = BASE + "/";
    }
    return Promise.reject(error);
  }
);

export function setToken(token: string) {
  localStorage.setItem("glucora_token", token);
}

export function clearToken() {
  localStorage.removeItem("glucora_token");
}

export function getToken() {
  return localStorage.getItem("glucora_token");
}
