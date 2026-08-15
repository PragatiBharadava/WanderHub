// ============================================================
//  WanderHub — Axios API Client
//  File    : src/services/api.js
//  Purpose : Single Axios instance used by all React components
//            and hooks to communicate with the Express backend.
//
//  Features:
//   • Base URL loaded from VITE_API_BASE_URL (.env)
//   • Request interceptor — auto-attaches JWT from localStorage
//     as "Authorization: Bearer <token>" on every request
//   • Response interceptor — handles 401 (token expired/invalid)
//     by clearing storage and redirecting to /login
// ============================================================

import axios from "axios";

// ── 1. Create Axios Instance ──────────────────────────────────
const api = axios.create({
    // Reads VITE_API_BASE_URL from frontend/.env
    // Falls back to localhost:5000/api in development
    baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api",

    timeout: 15000, // 15s — abort hanging requests cleanly

    headers: {
        "Content-Type": "application/json",
    },
});

// ── 2. Request Interceptor ────────────────────────────────────
// Runs before EVERY outgoing request.
// Checks localStorage for an existing "token" string and
// automatically appends it as: Authorization: Bearer <token>
api.interceptors.request.use(
    (config) => {
        // Read JWT saved during login / register
        const token = localStorage.getItem("token");

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config; // pass the (possibly modified) config onwards
    },
    (error) => {
        // Request setup failed before being sent (e.g. bad config)
        return Promise.reject(error);
    }
);

// ── 3. Response Interceptor ───────────────────────────────────
// Centralised handling for common HTTP error codes.
api.interceptors.response.use(
    // ── Success: pass response straight through ────────────────
    (response) => response,

    // ── Error: inspect status and handle globally ──────────────
    (error) => {
        const status = error.response?.status;
        const message = error.response?.data?.message || error.message;

        if (status === 401) {
            // Token expired or invalid — clear auth state and redirect
            localStorage.removeItem("token");
            localStorage.removeItem("user");

            // Redirect to login only if not already there
            if (window.location.pathname !== "/login") {
                window.location.href = "/login";
            }
        }

        if (status === 403) {
            console.warn("[API] 403 Forbidden — insufficient permissions.");
        }

        if (status >= 500) {
            console.error(`[API] Server error ${status}: ${message}`);
        }

        // Always reject so individual catch blocks can still handle it
        return Promise.reject(error);
    }
);

// ── 4. Named Helper Exports ───────────────────────────────────
// Optional convenience wrappers used across service files.
// Usage: import api, { get, post, put, del } from "./api";

export const get = (url, config) => api.get(url, config);
export const post = (url, data, config) => api.post(url, data, config);
export const put = (url, data, config) => api.put(url, data, config);
export const del = (url, config) => api.delete(url, config);

export default api;
