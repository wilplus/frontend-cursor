import { proxyRoute } from "@/app/api/_lib/proxyRoute";

export const runtime = "nodejs";

/** What the signed-in person does now: {role: "coach"}, {role: "student",
 *  step, prompt, take, before, fix}, or {role: null} with no coach. */
export const GET = proxyRoute("GET", "/v2/practice", { noStore: true });
