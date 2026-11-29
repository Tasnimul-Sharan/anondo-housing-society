import { createAuthClient } from "@neon/auth/next";

let client;
export function authClient() {
  if (!client) {
    client = createAuthClient();
  }
  return client;
}

export async function apiRequest(url, options = {}, _admin = false) {
  const headers = { ...options.headers };
  if (options.body && !(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }
  const response = await fetch(url, {
    credentials: "same-origin",
    ...options,
    headers,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(data.error || "Request failed. Please try again.");
    err.status = response.status;
    throw err;
  }
  return data;
}
