import "server-only";
import { proxyRoute } from "@/app/api/_lib/proxyRoute";

export const runtime = "nodejs";
export const maxDuration = 60;
export const POST = proxyRoute("POST", "/v2/user/lounge/moment/:snippetId/voxtral/:arcId/:takeId",
  { noStore: true, query: ["verbatim"] });
