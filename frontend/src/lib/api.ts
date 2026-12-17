export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

export async function apiFetch<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  const response = await fetch(url, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers ?? {}),
    },
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    try {
      const data = await response.json();
      if (Array.isArray(data?.error?.details) && data.error.details.length > 0) {
        const firstDetail = data.error.details[0];
        if (typeof firstDetail?.msg === "string") {
          message = firstDetail.msg.replace(/^Value error,\s*/i, "");
        }
      } else if (data?.error?.message) {
        message = data.error.message;
      } else if (typeof data?.detail === "string") {
        message = data.detail;
      }
    } catch {
      // Fallback to default message
    }
    throw new Error(message);
  }

  return response.json() as Promise<T>;
}
