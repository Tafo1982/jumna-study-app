"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

const SESSION_KEY = "studymate_session";
const USERS_KEY = "studymate_users";

export type User = {
  email: string;
  displayName: string;
};

type StoredUser = {
  email: string;
  password: string;
  displayName: string;
};

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  register: (displayName: string, email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  loginWithGoogle: () => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function getStoredUsers(): StoredUser[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(USERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveStoredUsers(users: StoredUser[]) {
  try {
    window.localStorage.setItem(USERS_KEY, JSON.stringify(users));
  } catch {
    // ignore
  }
}

function getStoredSession(): User | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setStoredSession(user: User | null) {
  try {
    if (user) {
      window.localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    } else {
      window.localStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // ignore
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const session = getStoredSession();
    setUser(session);
    setLoading(false);
  }, []);

  const login = useCallback(
    async (email: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      const users = getStoredUsers();
      const normalized = email.trim().toLowerCase();
      const found = users.find((u) => u.email.toLowerCase() === normalized);
      if (!found || found.password !== password) {
        return { ok: false, error: "Email ose fjalëkalimi i gabuar." };
      }
      const sessionUser: User = {
        email: found.email,
        displayName: found.displayName,
      };
      setStoredSession(sessionUser);
      setUser(sessionUser);
      return { ok: true };
    },
    []
  );

  const register = useCallback(
    async (
      displayName: string,
      email: string,
      password: string
    ): Promise<{ ok: boolean; error?: string }> => {
      const users = getStoredUsers();
      const normalized = email.trim().toLowerCase();
      if (users.some((u) => u.email.toLowerCase() === normalized)) {
        return { ok: false, error: "Ky email është i zënë." };
      }
      if (!displayName.trim() || !email.trim() || !password) {
        return { ok: false, error: "Plotëso të gjitha fushat." };
      }
      const newUser: StoredUser = {
        email: normalized,
        password,
        displayName: displayName.trim(),
      };
      saveStoredUsers([...users, newUser]);
      const sessionUser: User = {
        email: newUser.email,
        displayName: newUser.displayName,
      };
      setStoredSession(sessionUser);
      setUser(sessionUser);
      return { ok: true };
    },
    []
  );

  const loginWithGoogle = useCallback(async () => {
    // Optional: replace with real Firebase/signInWithPopup when backend is ready.
    // For now no-op; UI still shows "Hyr me Google" as optional.
  }, []);

  const logout = useCallback(() => {
    setStoredSession(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        loginWithGoogle,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
