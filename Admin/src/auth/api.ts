export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export const withAuthHeaders = (
  token: string | null,
  headers: HeadersInit = {}
) => {
  const nextHeaders = new Headers(headers);

  if (token) {
    nextHeaders.set("Authorization", `Bearer ${token}`);
  }

  return nextHeaders;
};

export const readErrorMessage = async (
  response: Response,
  fallback = "Request failed"
) => {
  const raw = await response.text().catch(() => "");

  if (!raw.trim()) {
    return fallback;
  }

  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed?.message === "string" && parsed.message.trim()) {
      return parsed.message;
    }
  } catch (_) {
    // Fall back to raw response text.
  }

  return raw.trim() || fallback;
};
