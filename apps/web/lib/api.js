const API_BASE_URL = process.env.NODE_ENV === "production"
  ? "/api/v1"
  : process.env.NEXT_PUBLIC_SERVER_URL;

function getApiBaseUrl() {
  if (!API_BASE_URL) {
    throw new Error("Missing required environment variable: NEXT_PUBLIC_SERVER_URL");
  }
  if (API_BASE_URL.startsWith("/")) {
    return API_BASE_URL.replace(/\/+$/, "");
  }

  const baseUrl = new URL(API_BASE_URL);
  const loopbackHosts = ["localhost", "127.0.0.1"];
  if (
    process.env.NODE_ENV === "development" &&
    typeof window !== "undefined" &&
    loopbackHosts.includes(baseUrl.hostname) &&
    !loopbackHosts.includes(window.location.hostname)
  ) {
    baseUrl.hostname = window.location.hostname;
  }

  return baseUrl.toString().replace(/\/+$/, "");
}

export async function api(endpoint, options = {}) {
  const url = endpoint.startsWith("http")
    ? endpoint
    : `${getApiBaseUrl()}/${endpoint.replace(/^\/+/, "")}`;

  // Automatically handle headers without overriding FormData boundary
  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(options.headers || {})
  };

  const config = {
    ...options,
    headers,
    credentials: "include"
  };

  const res = await fetch(url, config);

  // Handle 204 No Content or responses without a body
  if (res.status === 204) {
    return null;
  }

  let data = null;
  const contentType = res.headers.get("content-type");
  if (contentType && contentType.includes("application/json")) {
    try {
      data = await res.json();
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    const error = new Error(data?.error || `Request failed with status ${res.status}`);
    error.status = res.status;
    error.code = data?.code;
    error.details = data?.details;
    throw error;
  }

  return data;
}