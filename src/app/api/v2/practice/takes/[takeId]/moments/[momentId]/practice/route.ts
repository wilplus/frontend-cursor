import "server-only";
import { proxyRoute } from "@/app/api/_lib/proxyRoute";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Will's next line for one moment, written by the writer (backend N790 item 4). */
export const POST = proxyRoute("POST", "/v2/practice/takes/:takeId/moments/:momentId/practice", {
  body: "json", noStore: true,
});
