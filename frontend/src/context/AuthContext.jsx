import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { getCurrentUser, login as loginRequest, registerStudent } from "../services/authService";

const AuthContext = createContext(null);
const TOKEN_KEY = "librachat_token";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      if (!token) {
        if (active) setLoading(false);
        return;
      }

      try {
        const profile = await getCurrentUser();
        if (active) setUser(profile);
      } catch {
        localStorage.removeItem(TOKEN_KEY);
        if (active) {
          setToken(null);
          setUser(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    restoreSession();
    function handleUnauthorized() {
      localStorage.removeItem(TOKEN_KEY);
      if (active) {
        setToken(null);
        setUser(null);
        setLoading(false);
      }
    }
    window.addEventListener("librachat:unauthorized", handleUnauthorized);
    return () => {
      active = false;
      window.removeEventListener("librachat:unauthorized", handleUnauthorized);
    };
  }, []);

  async function login(credentials) {
    const result = await loginRequest(credentials);
    localStorage.setItem(TOKEN_KEY, result.access_token);
    try {
      const profile = await getCurrentUser();
      setUser(profile);
      setToken(result.access_token);
    } catch (error) {
      localStorage.removeItem(TOKEN_KEY);
      setUser(null);
      setToken(null);
      throw error;
    }
  }

  async function register(data) {
    await registerStudent(data);
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
  }

  const value = useMemo(
    () => ({ user, token, loading, login, register, logout }),
    [user, token, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }
  return context;
}
