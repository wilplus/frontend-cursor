export const CEO_CANONICAL_HOST = "dev.willpowerlab.com";
export const CEO_ROOT_PATH = "/admin";

const CEO_SURFACE_PATHS = [
  "/admin/setup",
  "/admin/students",
  "/admin/money",
  "/admin/you",
  "/admin/users",
  "/admin/project-deletions",
  // The rings panel (founder 2026-09-29): launches, rings, kill switches.
  "/admin/rings",
  // The pace panel, the research screen and the training-corpus admin page
  // are gone (N778).
  // The exercise library and the speaking errors page, out of the coach's
  // app and next to pace (founder 2026-10-06, CP3 A; decisions log N56.3).
  "/admin/library",
  "/admin/errors",
  // Booking page settings (founder 2026-10-13). The public /book pages stay
  // on the main host.
];
const CEO_API_PATHS = [
  "/api/v2/admin/users",
  // The first-visit path at the top of Users, sign-up included (N271, N207 item 6).
  "/api/v2/admin/first-visit-counts",
  "/api/v2/admin/tokens",
  "/api/v2/admin/project-deletions",
  "/api/v2/admin/rings",
  "/api/v2/admin/learning",
  "/api/v2/admin/booking",
  "/api/v2/admin/people",
  "/api/v2/user/speaking-patterns",
  "/api/v2/user/speaking-calibration",
];
/** BFF routes the CEO host serves WITHOUT taking them off the main host: the
 *  library and the speaking errors pages (and the pace panel's library count)
 *  read the same coach endpoints the coach's walk uses on the main host, and
 *  the coach gate on both pages reads the profile. The backend's
 *  `require_admin_or_coach` stays the authorization check. */
const CEO_SHARED_API_PATHS = [
  "/api/v2/user/trainings",
  "/api/v2/coach/exercises",
  "/api/v2/coach/catalogue",
  "/api/v2/coach/speaking-errors",
  "/api/v2/user/profile",
  // The training corpus's screens (backend N416, N511): the imports, the
  // clips, the mixed queue, an import's blind queue and the blind answers.
  "/api/v2/coach/training-imports",
  "/api/v2/coach/corpus",
  "/api/v2/coach/sessions",
  "/api/v2/coach/snippets",
  "/api/v2/coach/mlc2",
];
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

const REMOVED_PATHS = ["/admin/ceo", "/admin/ai", "/api/v2/admin/ceo", "/api/v2/admin/ai-page"];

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

  if (pathname === CEO_ROOT_PATH || CEO_SURFACE_PATHS.some((path) => isPathOrChild(pathname, path))) {
    return { action: "redirect-to-ceo-host", isCeoHost: false };
  }
  if (CEO_API_PATHS.some((path) => isPathOrChild(pathname, path))) {
    return { action: "not-found", isCeoHost: false };
  }

  return { action: "allow", isCeoHost: false };
}
