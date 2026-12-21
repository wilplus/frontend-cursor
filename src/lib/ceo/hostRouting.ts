export const CEO_CANONICAL_HOST = "dev.willpowerlab.com";
export const CEO_ROOT_PATH = "/admin";

const CEO_SURFACE_PATHS = [
  "/admin/setup",
  "/admin/students",
  "/admin/money",
  "/admin/you",
  "/admin/project-deletions",
  "/admin/rings",
];
const CEO_API_PATHS = [
  "/api/v2/admin/project-deletions",
  "/api/v2/admin/rings",
];
const CEO_SHARED_API_PATHS: string[] = [];
const CEO_HOST_API_PATHS = [...CEO_API_PATHS, ...CEO_SHARED_API_PATHS];

export type CeoHostRouteAction =
  | "allow"
  | "redirect-to-ceo"
  | "redirect-to-ceo-host"
  | "not-found";

export interface CeoHostRouteDecision {
  action: CeoHostRouteAction;
  isCeoHost: boolean;
}

export function ceoCanonicalUrl(currentUrl: string): URL {
  const destination = new URL(currentUrl);
  destination.protocol = "https:";
  destination.hostname = CEO_CANONICAL_HOST;
  destination.port = "";
  return destination;
}

function hostnameFromHeaders(
  hostHeader: string | null,
  forwardedHostHeader: string | null
): string {
  const forwardedHost = forwardedHostHeader?.split(",")[0]?.trim();
  const host = forwardedHost || hostHeader?.trim() || "";

  if (host.startsWith("[")) {
    return host.slice(1, host.indexOf("]")).toLowerCase();
  }

  return host.split(":")[0]?.toLowerCase() ?? "";
}

function isPathOrChild(pathname: string, root: string): boolean {
  return pathname === root || pathname.startsWith(`${root}/`);
}

const REMOVED_PATHS = ["/admin", "/api/v2/admin", "/admin/ceo", "/admin/ai", "/api/v2/admin/ceo", "/api/v2/admin/ai-page"];

function isRemovedPath(pathname: string): boolean {
  return REMOVED_PATHS.some((path) => isPathOrChild(pathname, path));
}

function isLocalHostname(hostname: string): boolean {
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "::1"
  );
}

function isAllowedOnCeoHost(pathname: string): boolean {
  if (pathname === CEO_ROOT_PATH) return true;
  if (CEO_SURFACE_PATHS.some((path) => isPathOrChild(pathname, path))) {
    return true;
  }
  if (CEO_HOST_API_PATHS.some((path) => isPathOrChild(pathname, path))) return true;
  if (/^\/api\/v2\/user\/sessions\/[^/]+\/readout$/.test(pathname)) return true;
  if (pathname === "/api/v2/admin/whoami") return true;
  if (isPathOrChild(pathname, "/api/auth")) return true;
  if (isPathOrChild(pathname, "/auth")) return true;

  return [
    "/login",
    "/signup",
    "/reset-password",
    "/update-password",
    "/logged-out",
    "/icon",
    "/manifest.webmanifest",
  ].includes(pathname);
}

/**
 * Keep the CEO surface on its own hostname without turning hostname routing
 * into an authorization boundary. AdminGate and the backend's admin decorator
 * remain the security checks; this policy only controls which UI a host serves.
 */
function ceoHostDecision(pathname: string): CeoHostRouteDecision {
  if (pathname === "/") {
    return { action: "redirect-to-ceo", isCeoHost: true };
  }
  if (isAllowedOnCeoHost(pathname)) {
    return { action: "allow", isCeoHost: true };
  }
  if (isPathOrChild(pathname, "/api")) {
    return { action: "not-found", isCeoHost: true };
  }
  return { action: "redirect-to-ceo", isCeoHost: true };
}

export function decideCeoHostRoute({
  hostHeader,
  forwardedHostHeader,
  pathname,
}: {
  hostHeader: string | null;
  forwardedHostHeader: string | null;
  pathname: string;
}): CeoHostRouteDecision {
  const hostname = hostnameFromHeaders(hostHeader, forwardedHostHeader);

  // Deleted pages answer "not found" on every host, including local review.
  if (isRemovedPath(pathname)) {
    return { action: "not-found", isCeoHost: hostname === CEO_CANONICAL_HOST };
  }

  // Local review must keep working with both `next dev` and `next start`.
  if (!hostname || isLocalHostname(hostname)) {
    return { action: "allow", isCeoHost: false };
  }

  if (hostname === CEO_CANONICAL_HOST) {
    return ceoHostDecision(pathname);
  }

  if (pathname === CEO_ROOT_PATH || CEO_SURFACE_PATHS.some((path) => isPathOrChild(pathname, path))) {
    return { action: "redirect-to-ceo-host", isCeoHost: false };
  }
  if (CEO_API_PATHS.some((path) => isPathOrChild(pathname, path))) {
    return { action: "not-found", isCeoHost: false };
  }

  return { action: "allow", isCeoHost: false };
}
