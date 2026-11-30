import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "http://localhost:8081",
    withCredentials: true,
});

let onSessionExpired = () => {};

export function setSessionExpiredHandler(handler) {
    onSessionExpired = handler;
}

api.interceptors.response.use(
    (response) => response,
    (error) => {
        const url = error.config?.url || "";
        const isAuthCall =
            url.includes("/api/auth/login") ||
            url.includes("/api/auth/signup") ||
            url.includes("/api/auth/me");
        if (error.response?.status === 401 && !isAuthCall) {
            onSessionExpired();
        }
        return Promise.reject(error);
    }
);

export default api;