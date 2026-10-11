import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { api } from "../api.js";

// Replaces `currUser` from res.locals. The session cookie lives in the browser;
// this context just remembers who the server says is logged in.
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // On first load ask the server who we are.
  useEffect(() => {
    let active = true;
    api
      .get("/me")
      .then((data) => {
        if (active) setUser(data.user);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      async login(credentials) {
        const data = await api.post("/login", credentials);
        setUser(data.user);
        return data;
      },
      async signup(details) {
        const data = await api.post("/signup", details);
        setUser(data.user);
        return data;
      },
      async logout() {
        const data = await api.post("/logout");
        setUser(null);
        return data;
      },
    }),
    [user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
