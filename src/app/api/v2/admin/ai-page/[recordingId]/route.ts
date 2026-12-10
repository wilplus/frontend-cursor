import "server-only";
import { proxyRoute } from "@/app/api/_lib/proxyRoute";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* One recording's moments, and one label. The founder gate stays on the backend. */
export const GET = proxyRoute("GET", "/v2/admin/ai-page/:recordingId", { noStore: true });
export const POST = proxyRoute("POST", "/v2/admin/ai-page/:recordingId", { body: "json", noStore: true });
