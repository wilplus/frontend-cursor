import "server-only";
import { relayAudio } from "@/app/api/_lib/backend";
import { proxyRoute } from "@/app/api/_lib/proxyRoute";

export const runtime = "nodejs";
export const GET = proxyRoute("GET", "/v2/user/lounge/moment/:snippetId/voxtral/:arcId/:takeId/audio",
  { relay: relayAudio, range: true, noStore: true, query: ["verbatim"] });
