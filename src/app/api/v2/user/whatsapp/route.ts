import { proxyRoute } from "@/app/api/_lib/proxyRoute";

export const runtime = "nodejs";

/* The signed-in person's WhatsApp number. Settings and WhatsApp sign-up
   save it here. The backend owns the format rule. */
export const GET = proxyRoute("GET", "/v2/user/whatsapp", { noStore: true });
export const PUT = proxyRoute("PUT", "/v2/user/whatsapp", { body: "json", noStore: true });
export const DELETE = proxyRoute("DELETE", "/v2/user/whatsapp", { noStore: true });
