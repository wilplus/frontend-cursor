import { bffFetch } from "@/lib/api/bffFetch";

export type MessageHit = { id: string; chat: string; text: string; lounge?: boolean };
type SearchPage = { hits: MessageHit[]; next_cursor: string | null };

export async function searchChatMessages(query: string, cursor: string | null): Promise<SearchPage> {
  const result = await bffFetch("/api/v2/user/chat-message-search", {
    method: "POST", cache: "no-store", json: { q: query, cursor },
  });
  const page = result.kind === "response" && result.ok ? result.body as SearchPage | null : null;
  if (!page || !Array.isArray(page.hits)) throw new Error("Chat search failed");
  return page;
}
