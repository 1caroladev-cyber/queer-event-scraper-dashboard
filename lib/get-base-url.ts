export function getBaseUrl() {
  if (typeof window !== "undefined") {
    // Browser — always safe
    return window.location.origin;
  }

  // Server-side
  if (process.env.NEXT_PUBLIC_BASE_URL) {
    return process.env.NEXT_PUBLIC_BASE_URL;
  }

  // Fall back to localhost in dev
  return "http://localhost:3000";
}