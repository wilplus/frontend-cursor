import "server-only";
import { proxyRoute } from "@/app/api/_lib/proxyRoute";

export const runtime = "nodejs";

/** A Take's moments, shakiest first, with their words (backend N790 item 3, N793). */
export const GET = proxyRoute("GET", "/v2/practice/takes/:takeId/moments", { noStore: true });
