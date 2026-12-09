import { createContext, useEffect, useRef, useState } from "react";
import { getCurrentUser, logoutSession } from "../api/auth";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const authRevision = useRef(0);

  useEffect(() => {
    // Remove credentials saved by the previous localStorage-based frontend.
    localStorage.removeItem("campuspulse_token");
    localStorage.removeItem("campuspulse_student");
    let active = true;
    const revision = authRevision.current;
    getCurrentUser()
      .then((currentUser) => { if (active && revision === authRevision.current) setUser(currentUser); })
      .catch(() => { if (active && revision === authRevision.current) setUser(null); })
      .finally(() => { if (active) setIsAuthLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const clearExpiredSession = () => setUser(null);
    window.addEventListener("campuspulse:session-expired", clearExpiredSession);
    return () => window.removeEventListener("campuspulse:session-expired", clearExpiredSession);
  }, []);

  const loginVerifiedStudent = (userData) => {
    authRevision.current += 1;
    setUser(userData);
    setIsAuthLoading(false);
  };

  const logout = async () => {
    try {
      await logoutSession();
    } finally {
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      isAuthLoading,
      isVerifiedStudent: user?.role === "student" && !!user?.verified,
      loginVerifiedStudent,
      logout,
    }}>
      {children}
    </AuthContext.Provider>
  );
}
