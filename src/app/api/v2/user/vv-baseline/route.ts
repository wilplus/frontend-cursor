import "server-only";
import { proxyRoute } from "@/app/api/_lib/proxyRoute";

export const runtime = "nodejs";

/* Whether a new speaker may record yet, and how full the warm-up is (N718). */
export const GET = proxyRoute("GET", "/v2/user/vv-baseline", { noStore: true });

export const POST = proxyRoute("POST", "/v2/user/vv-baseline", { noStore: true, body: "json" });
