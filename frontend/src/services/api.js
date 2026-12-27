
import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  withCredentials: true,
});

let authHandlers = {
  getAccessToken: () => null,
  onRefreshSuccess: () => {},
  onRefreshFailure: () => {},
};

// The Redux store registers these callbacks after it is created.
export const configureApi = (handlers) => {
  authHandlers = { ...authHandlers, ...handlers };
};

let refreshPromise = null;


const getCsrfCookie = () => {
  const cookie = document.cookie
    .split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith("XSRF-TOKEN="));

  return cookie
    ? decodeURIComponent(cookie.substring("XSRF-TOKEN=".length))
    : null;
};

let csrfPromise = null;

const ensureCsrfToken = async () => {
  const token = getCsrfCookie();

  if (token) {
    return token;
  }

  if (!csrfPromise) {
    csrfPromise = api
      .get("/api/auth/csrf")
      .then(() => {
        const fetchedToken = getCsrfCookie();

        if (!fetchedToken) {
          throw new Error("Unable to obtain CSRF token.");
        }

        return fetchedToken;
      })
      .finally(() => {
        csrfPromise = null;
      });
  }

  return csrfPromise;
};


const authEndpoints = [
  "/api/auth/login",
  "/api/auth/refresh",
  "/api/auth/logout",
];


// Add the current access token and CSRF token to requests.
api.interceptors.request.use(async (config) => {
  const accessToken = authHandlers.getAccessToken();

  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }

  const method = config.method?.toLowerCase();
  const requiresCsrf = ["post", "put", "patch", "delete"].includes(method);

  if (requiresCsrf) {
    // Get the existing CSRF token, or fetch one if it is missing.
    const csrfToken = await ensureCsrfToken();

    if (!config.headers) {
      config.headers = {};
    }

    // Spring Security expects this header for state-changing requests.
    config.headers["X-XSRF-TOKEN"] = csrfToken;

    console.log("API URL:", config.url);
    console.log("CSRF token available:", Boolean(csrfToken));
    console.log(
      "CSRF header attached:",
      Boolean(config.headers["X-XSRF-TOKEN"])
    );
  }

  return config;
});

// If a protected API returns 401, refresh the access token once and retry.
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (!originalRequest || error.response?.status !== 401) {
      return Promise.reject(error);
    }

    const isAuthEndpoint = authEndpoints.some((url) =>
      originalRequest.url?.includes(url)
    );

    if (isAuthEndpoint || originalRequest._retry) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      // Multiple simultaneous 401 responses share one refresh request.
      if (!refreshPromise) {
        refreshPromise = api
          .post("/api/auth/refresh")
          .then((response) => {
            authHandlers.onRefreshSuccess(response.data);
            return response.data;
          })
          .finally(() => {
            refreshPromise = null;
          });
      }

      const refreshedData = await refreshPromise;

      originalRequest.headers.Authorization =
        `Bearer ${refreshedData.accessToken}`;

      return api(originalRequest);
    } catch (refreshError) {
      authHandlers.onRefreshFailure();
      return Promise.reject(refreshError);
    }
  }
);

export default api;
