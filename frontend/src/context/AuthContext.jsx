import { createContext, useContext, useState, useEffect } from "react";
import { login as apiLogin, register as apiRegister } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const email = localStorage.getItem("email");
    const role = localStorage.getItem("role");
    if (token && email) {
      setUser({ token, email, role });
    }
    setLoading(false);
  }, []);

  async function login(email, password) {
    const res = await apiLogin(email, password);
    const { token, email: userEmail, role } = res.data;
    localStorage.setItem("token", token);
    localStorage.setItem("email", userEmail);
    localStorage.setItem("role", role);
    setUser({ token, email: userEmail, role });
  }

  async function register(email, password, role) {
    const res = await apiRegister(email, password, role);
    const { token, email: userEmail, role: userRole } = res.data;
    localStorage.setItem("token", token);
    localStorage.setItem("email", userEmail);
    localStorage.setItem("role", userRole);
    setUser({ token, email: userEmail, role: userRole });
  }

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("email");
    localStorage.removeItem("role");
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
