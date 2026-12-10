export const ADMIN_HOST =
  (process.env.ADMIN_HOST || "admin.kohinoor-pvt-ltd.vercel.app").toLowerCase();
const TEMPORARY_ADMIN_HOST = "kohinoor-pvt-ltd.vercel.app";

export function isAdminHostname(host: string | null): boolean {
  const hostname = host?.split(":", 1)[0].toLowerCase();

  if (
    process.env.NODE_ENV !== "production" &&
    (hostname === "localhost" || hostname === "127.0.0.1")
  ) {
    return true;
  }

  return hostname === ADMIN_HOST || hostname === TEMPORARY_ADMIN_HOST;
}