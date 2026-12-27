import api from "./api"; 

const CSRF_COOKIE_NAME = "XSRF-TOKEN";

export const getCsrfToken = () => {
  const csrfCookie = document.cookie
    .split(";")
    .find((c) => c.trim().startsWith(`${CSRF_COOKIE_NAME}=`));

  if (!csrfCookie) return null;

  return decodeURIComponent(
    csrfCookie.trim().substring(CSRF_COOKIE_NAME.length + 1)
  );
};

export const fetchCsrfToken = async () => {
  await api.get("/api/auth/csrf");

  const token = getCsrfToken();
  if (!token) {
    throw new Error("CSRF token was not found in the browser cookies.");
  }
  return token;
};