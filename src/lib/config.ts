// Everything the browser needs to know about where the API lives and how often to renew the sign-in.

export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000").replace(/\/+$/, "");
export const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

// While the app is open, the sign-in is renewed in the background this often (default 12 hours).
// Keep it comfortably shorter than the access token's lifetime (1 day).
const minutes = Number(process.env.NEXT_PUBLIC_REFRESH_EVERY_MINUTES);
export const REFRESH_EVERY_MS = (Number.isFinite(minutes) && minutes > 0 ? minutes : 720) * 60_000;

// Pages that need a signed-in person. Losing the session on one of these sends you to /login.
export const PROTECTED_PATHS = ["/dashboard"];
