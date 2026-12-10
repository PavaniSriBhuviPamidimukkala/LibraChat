import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { getCurrentUser, login as loginRequest, registerStudent } from "../services/authService";

const AuthContext = createContext(null);
const TOKEN_KEY = "librachat_token";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState("");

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
      } catch (error) {
        if (error.response?.status === 401) {
          localStorage.removeItem(TOKEN_KEY);
          if (active) {
            setToken(null);
            setUser(null);
          }
        } else if (active) {
          setSessionError("Unable to verify your saved session. Check your connection and sign in again.");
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
    setSessionError("");
    const result = await loginRequest(credentials);
    localStorage.setItem(TOKEN_KEY, result.access_token);
    try {
      const profile = await getCurrentUser();
      setUser(profile);
      setToken(result.access_token);
      setSessionError("");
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
    setSessionError("");
  }

  const value = useMemo(
    () => ({ user, token, loading, sessionError, login, register, logout }),
    [user, token, loading, sessionError],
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
