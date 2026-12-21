import { bffFetch } from "@/lib/api/bffFetch";

/** Whether a join link opens anything, before anyone signs in. */
export async function joinLinkOpens(token: string): Promise<boolean> {
  try {
    const result = await bffFetch(`/api/v2/chats/join/${encodeURIComponent(token)}`, {
      method: "GET",
      auth: "optional",
      cache: "no-store",
    });
    return result.kind === "response" && result.ok;
  } catch {
    return false;
  }
}

export type JoinResult = { kind: "joined"; chatId: string } | { kind: "signin" } | { kind: "refused" };

/** Joining through someone's link: the chat made, or found, for the two. */
export async function joinChatLink(token: string): Promise<JoinResult> {
  try {
    const result = await bffFetch(`/api/v2/chats/join/${encodeURIComponent(token)}`, {
      method: "POST",
      json: {},
      cache: "no-store",
    });
    if (result.kind === "unauthenticated") return { kind: "signin" };
    if (result.kind !== "response") return { kind: "refused" };
    if (result.status === 401) return { kind: "signin" };
    const chat = result.ok && result.body && typeof result.body === "object"
      ? (result.body as { chat?: { id?: unknown } }).chat
      : null;
    return chat && typeof chat.id === "string" ? { kind: "joined", chatId: chat.id } : { kind: "refused" };
  } catch {
    return { kind: "refused" };
  }
}
