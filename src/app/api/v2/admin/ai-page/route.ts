import "server-only";
import { proxyRoute } from "@/app/api/_lib/proxyRoute";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* The founder's recordings. The backend's founder gate is the authorization. */
export const GET = proxyRoute("GET", "/v2/admin/ai-page", { noStore: true });
