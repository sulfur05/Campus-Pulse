import { createContext, useState, useEffect } from "react";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("campuspulse_student");
    return saved ? JSON.parse(saved) : null;
  });

  useEffect(() => {
    if (user) {
      localStorage.setItem("campuspulse_student", JSON.stringify(user));
    } else {
      localStorage.removeItem("campuspulse_student");
    }
  }, [user]);

  const loginVerifiedStudent = (userData, token) => {
    localStorage.setItem("campuspulse_token", token);
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem("campuspulse_token");
    localStorage.removeItem("campuspulse_student");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, isVerifiedStudent: !!user?.verified, loginVerifiedStudent, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
