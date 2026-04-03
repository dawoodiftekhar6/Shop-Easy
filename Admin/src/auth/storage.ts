export const ADMIN_STORAGE_KEY = "easy-shop-admin-auth";

const clearLegacyLocalSession = () => {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.removeItem(ADMIN_STORAGE_KEY);
  } catch {
    // Ignore storage access errors.
  }
};

const getSessionStorage = () => {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
};

export const readStoredAdminSession = (): unknown => {
  clearLegacyLocalSession();

  try {
    const storage = getSessionStorage();
    const raw = storage?.getItem(ADMIN_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

export const persistStoredAdminSession = (session: unknown | null) => {
  clearLegacyLocalSession();

  const storage = getSessionStorage();
  if (!storage) {
    return;
  }

  if (!session) {
    storage.removeItem(ADMIN_STORAGE_KEY);
    return;
  }

  storage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(session));
};

export const readStoredAdminToken = () => {
  const session = readStoredAdminSession() as { token?: string } | null;
  const token = String(session?.token ?? "").trim();
  return token || null;
};
