import "server-only";
import { proxyRoute } from "@/app/api/_lib/proxyRoute";

export const runtime = "nodejs";

/** Read prior consent or withdraw it and delete saved answers (N739). */
export const GET = proxyRoute("GET", "/v2/plan/consent", { noStore: true });
export const POST = proxyRoute("POST", "/v2/plan/consent", { body: "json", noStore: true });
