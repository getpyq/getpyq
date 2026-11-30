import React, { createContext, useContext, useState, useEffect } from "react";
import { User, UserRole, OTPResponse } from "../types";
import {
  loginUser,
  signupUser,
  sendResetOTP,
  verifyResetOTP,
  resetPassword as apiResetPassword,
} from "../lib/api";

export const AUTH_STORAGE_KEY = "getpyq_auth_user_session";

function normalizeRole(role: unknown): UserRole {
  return String(role || "").trim().toLowerCase() === "admin"
    ? "admin"
    : "contributor";
}

function normalizeSessionUser(raw: any): User {
  return {
    serialId: String(raw.serialId || "").trim().toUpperCase(),
    name: String(raw.name || "").trim(),
    branch: String(raw.branch || "CSE").trim(),
    regdNo: String(raw.regdNo || "").trim().toUpperCase(),
    email: String(raw.email || "").trim().toLowerCase(),
    role: normalizeRole(raw.role),
    createdAt: String(raw.createdAt || new Date().toISOString()),
  };
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isLoading: boolean;
  login: (identifier: string, password: string, rememberMe?: boolean) => Promise<User>;
  signup: (data: {
    name: string;
    branch: string;
    regdNo: string;
    email: string;
    password: string;
  }) => Promise<User>;
  logout: () => void;
  sendOTP: (identifier: string) => Promise<OTPResponse>;
  verifyOTP: (identifier: string, otp: string) => Promise<{ success: boolean; message: string }>;
  resetPassword: (
    identifier: string,
    otp: string,
    newPassword: string
  ) => Promise<{ success: boolean; message: string }>;
  isAuthModalOpen: boolean;
  authModalMode: "login" | "signup" | "forgot";
  openAuthModal: (mode?: "login" | "signup" | "forgot") => void;
  closeAuthModal: () => void;
  isMyUploadsOpen: boolean;
  openMyUploads: () => void;
  closeMyUploads: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function persistAuthSession(userObj: User, rememberMe: boolean) {
  const serialized = JSON.stringify(userObj);
  try {
    if (rememberMe) {
      localStorage.setItem(AUTH_STORAGE_KEY, serialized);
      sessionStorage.removeItem(AUTH_STORAGE_KEY);
    } else {
      sessionStorage.setItem(AUTH_STORAGE_KEY, serialized);
      localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  } catch {}
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<"login" | "signup" | "forgot">("login");
  const [isMyUploadsOpen, setIsMyUploadsOpen] = useState(false);

  // Restore authenticated session from sessionStorage or localStorage on mount
  useEffect(() => {
    try {
      const sessionStored = sessionStorage.getItem(AUTH_STORAGE_KEY);
      const localStored = localStorage.getItem(AUTH_STORAGE_KEY);
      const raw = sessionStored || localStored;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.serialId && parsed.email) {
          setUser(normalizeSessionUser(parsed));
        }
      }
    } catch (e) {
      console.warn("Failed to load auth session", e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const login = async (
    identifier: string,
    password: string,
    rememberMe = true
  ): Promise<User> => {
    const res = await loginUser(identifier, password);
    if (!res.user) {
      throw new Error(res.message || "Failed to sign in.");
    }
    const normalizedUser = normalizeSessionUser(res.user);
    setUser(normalizedUser);
    persistAuthSession(normalizedUser, rememberMe);
    setIsAuthModalOpen(false);
    return normalizedUser;
  };

  const signup = async (data: {
    name: string;
    branch: string;
    regdNo: string;
    email: string;
    password: string;
  }): Promise<User> => {
    const res = await signupUser(data);
    if (!res.user) {
      throw new Error(res.message || "Registration failed.");
    }
    const normalizedUser = normalizeSessionUser({ ...res.user, role: "contributor" });
    setUser(normalizedUser);
    persistAuthSession(normalizedUser, true);
    setIsAuthModalOpen(false);
    return normalizedUser;
  };

  const logout = () => {
    setUser(null);
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      sessionStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {}
    setIsMyUploadsOpen(false);
  };

  const sendOTP = async (identifier: string): Promise<OTPResponse> => {
    return await sendResetOTP(identifier);
  };

  const verifyOTP = async (
    identifier: string,
    otp: string
  ): Promise<{ success: boolean; message: string }> => {
    return await verifyResetOTP(identifier, otp);
  };

  const resetPassword = async (
    identifier: string,
    otp: string,
    newPassword: string
  ): Promise<{ success: boolean; message: string }> => {
    return await apiResetPassword(identifier, otp, newPassword);
  };

  const openAuthModal = (mode: "login" | "signup" | "forgot" = "login") => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
  };

  const openMyUploads = () => {
    setIsMyUploadsOpen(true);
  };

  const closeMyUploads = () => {
    setIsMyUploadsOpen(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isAdmin: user?.role === "admin",
        isLoading,
        login,
        signup,
        logout,
        sendOTP,
        verifyOTP,
        resetPassword,
        isAuthModalOpen,
        authModalMode,
        openAuthModal,
        closeAuthModal,
        isMyUploadsOpen,
        openMyUploads,
        closeMyUploads,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
