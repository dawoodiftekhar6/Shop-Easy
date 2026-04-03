import React from "react";
import { API_URL } from "./api";
import {
  persistStoredAdminSession,
  readStoredAdminSession,
} from "./storage";

export type AdminUser = {
  id: string;
  firstName: string;
  lastName: string;
  contact: string;
  address: string;
  pincode: string;
  email: string;
  role: "admin" | "super_admin";
  approvalStatus?: "pending" | "approved" | "rejected";
  approvedAt?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  lastLoginAt?: string | null;
};

type AdminSession = {
  token: string;
  user: AdminUser;
};

type AdminAuthContextValue = {
  token: string | null;
  user: AdminUser | null;
  isAuthenticated: boolean;
  isSuperAdmin: boolean;
  isLoading: boolean;
  setSession: (session: AdminSession) => void;
  logout: () => void;
};

export const getAdminHomePath = (user: Pick<AdminUser, "role"> | null) =>
  user?.role === "super_admin" ? "/dashboard" : "/account";

const normalizeSession = (value: unknown): AdminSession | null => {
  if (!value || typeof value !== "object") {
    return null;
  }

  const session = value as Partial<AdminSession>;
  const token = String(session.token ?? "").trim();
  const user = session.user;

  const role = user && typeof user === "object" ? user.role : null;

  if (
    !token ||
    !user ||
    typeof user !== "object" ||
    (role !== "admin" && role !== "super_admin")
  ) {
    return null;
  }

  return {
    token,
    user: {
      id: String(user.id ?? "").trim(),
      firstName: String(user.firstName ?? "").trim(),
      lastName: String(user.lastName ?? "").trim(),
      contact: String(user.contact ?? "").trim(),
      address: String(user.address ?? "").trim(),
      pincode: String(user.pincode ?? "").trim(),
      email: String(user.email ?? "").trim(),
      role,
      approvalStatus:
        user.approvalStatus === "pending"
          ? "pending"
          : user.approvalStatus === "rejected"
          ? "rejected"
          : "approved",
      approvedAt: user.approvedAt ? String(user.approvedAt) : null,
      createdAt: user.createdAt ? String(user.createdAt) : null,
      updatedAt: user.updatedAt ? String(user.updatedAt) : null,
      lastLoginAt: user.lastLoginAt ? String(user.lastLoginAt) : null,
    },
  };
};

const AdminAuthContext = React.createContext<AdminAuthContextValue | null>(null);

export const AdminAuthProvider: React.FC<React.PropsWithChildren> = ({
  children,
}) => {
  const initialSessionRef = React.useRef<AdminSession | null>(
    normalizeSession(readStoredAdminSession())
  );
  const [session, setSessionState] = React.useState<AdminSession | null>(
    initialSessionRef.current
  );
  const [isLoading, setIsLoading] = React.useState(
    Boolean(initialSessionRef.current)
  );

  React.useEffect(() => {
    const storedSession = initialSessionRef.current;

    if (!storedSession?.token) {
      setIsLoading(false);
      return;
    }

    let active = true;
    const controller = new AbortController();

    const validateStoredSession = async () => {
      try {
        const response = await fetch(`${API_URL}/api/admin/auth/me`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${storedSession.token}`,
          },
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Stored admin session is no longer valid.");
        }

        const data = await response.json();
        const normalized = normalizeSession({
          token: storedSession.token,
          user: data?.user,
        });

        if (!active) {
          return;
        }

        setSessionState(normalized);
        persistStoredAdminSession(normalized);
      } catch (error) {
        if (!active || (error instanceof DOMException && error.name === "AbortError")) {
          return;
        }

        setSessionState(null);
        persistStoredAdminSession(null);
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    void validateStoredSession();

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  const setSession = React.useCallback((nextSession: AdminSession) => {
    const normalized = normalizeSession(nextSession);
    setSessionState(normalized);
    persistStoredAdminSession(normalized);
    setIsLoading(false);
  }, []);

  const logout = React.useCallback(() => {
    setSessionState(null);
    persistStoredAdminSession(null);
    setIsLoading(false);
  }, []);

  const value = React.useMemo(
    () => ({
      token: session?.token ?? null,
      user: session?.user ?? null,
      isAuthenticated: Boolean(
        session?.token &&
          (session.user.role === "admin" || session.user.role === "super_admin")
      ),
      isSuperAdmin: session?.user?.role === "super_admin",
      isLoading,
      setSession,
      logout,
    }),
    [isLoading, logout, session, setSession]
  );

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
    </AdminAuthContext.Provider>
  );
};

export const useAdminAuth = () => {
  const context = React.useContext(AdminAuthContext);

  if (!context) {
    throw new Error("useAdminAuth must be used inside AdminAuthProvider");
  }

  return context;
};
