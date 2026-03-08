import axios from "axios";

// In production (Vercel) VITE_API_URL points to the Render backend.
// In development the Vite proxy forwards /api → localhost:5064.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL
    ? `${import.meta.env.VITE_API_URL}/api`
    : "/api",
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auto-logout on 401 — but NOT on auth endpoints (login/register return 401
// for wrong credentials and the page handles the error itself)
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const isAuthEndpoint = err.config?.url?.startsWith("/auth/");
    if (err.response?.status === 401 && !isAuthEndpoint) {
      localStorage.removeItem("token");
      window.location.href = "/login";
    }
    return Promise.reject(err);
  },
);

// ── Auth ──────────────────────────────────────────
export const login = (email, password) =>
  api.post("/auth/login", { email, password });

export const register = (email, password, role = "Developer") =>
  api.post("/auth/register", { email, password, role });

// ── Services ──────────────────────────────────────
export const getServices = () => api.get("/services");
export const getService = (id) => api.get(`/services/${id}`);
export const createService = (data) => api.post("/services", data);
export const updateService = (id, data) => api.put(`/services/${id}`, data);
export const deleteService = (id) => api.delete(`/services/${id}`);
export const getServiceLogs = (id, limit = 50) =>
  api.get(`/services/${id}/logs?limit=${limit}`);

// ── Dashboard ─────────────────────────────────────
export const getDashboard = () => api.get("/dashboard");

// ── Users (Admin) ─────────────────────────────────
export const getUsers = () => api.get("/users");
export const updateUserRole = (id, role) =>
  api.put(`/users/${id}/role`, { role });
export const assignUserTeam = (id, teamId) =>
  api.put(`/users/${id}/team`, { teamId });
export const deleteUser = (id) => api.delete(`/users/${id}`);

// ── Teams ─────────────────────────────────────────
export const getTeams = () => api.get("/teams");
export const getMyTeam = () => api.get("/teams/my");
export const findUserByEmail = (email) =>
  api.get(`/teams/find-user?email=${encodeURIComponent(email)}`);
export const createTeam = (name) => api.post("/teams", { name });
export const deleteTeam = (id) => api.delete(`/teams/${id}`);
export const addTeamMember = (teamId, userId) =>
  api.post(`/teams/${teamId}/members`, { userId });
export const removeTeamMember = (teamId, userId) =>
  api.delete(`/teams/${teamId}/members/${userId}`);

export default api;
