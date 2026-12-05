import { proxyRoute } from "@/app/api/_lib/proxyRoute";

export const POST = proxyRoute("POST", "/v2/user/chat-message-search", { body: "json", noStore: true });
