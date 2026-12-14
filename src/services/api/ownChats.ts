import { bffFetch } from "@/lib/api/bffFetch";

/** Legacy sections still identify the owner’s archive and personal history. */
export type OwnChatSection = "speaking" | "principles" | "will";

export type OwnChat = {
  id: string;
  title: string;
  arcId: string | null;
  section: OwnChatSection | null;
  lastUsedAt: string | null;
  archived?: boolean;
  deletionRequested?: boolean;
};

const SECTIONS: readonly OwnChatSection[] = ["speaking", "principles", "will"];

function ownChatOf(raw: unknown): OwnChat | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  if (typeof row.id !== "string" || !row.id) return null;
  const section = SECTIONS.find((value) => value === row.section) ?? null;
  return {
    id: row.id,
    title: typeof row.title === "string" ? row.title : "",
    arcId: typeof row.arc_id === "string" && row.arc_id ? row.arc_id : null,
    section,
    lastUsedAt: typeof row.last_used_at === "string" ? row.last_used_at : null,
    archived: row.archived === true,
    deletionRequested: typeof row.deletion_requested === "boolean" ? row.deletion_requested : undefined,
  };
}

const ENDPOINT = "/api/v2/user/own-chats";

/** Match the server exactly. A renamed section or a linked project stays usable. */
export function isRetiredSection(chat: OwnChat): boolean {
  return chat.section === "principles" && !chat.arcId && (!chat.title || chat.title === "Principles");
}

/** The owner’s archived records can appear in both lists during the transition. */
export async function listOwnChats({ includeRetired = false } = {}): Promise<OwnChat[] | null> {
  const result = await bffFetch(ENDPOINT, { cache: "no-store" });
  if (result.kind !== "response" || !result.ok) return null;
  const body = result.body as { chats?: unknown; retired?: unknown } | null;
  if (!Array.isArray(body?.chats)) return null;
  const chats = body.chats.map(ownChatOf).filter((chat): chat is OwnChat => chat !== null);
  if (!includeRetired || !Array.isArray(body.retired)) return chats;
  const seen = new Set(chats.map(chat => chat.id));
  for (const raw of body.retired) {
    const chat = ownChatOf(raw);
    if (!chat || !isRetiredSection(chat) || seen.has(chat.id)) continue;
    seen.add(chat.id);
    chats.push(chat);
  }
  return chats;
}

export async function createOwnChat(title?: string, protectedIds?: string[]): Promise<OwnChat | null> {
  const result = await bffFetch(ENDPOINT, { method: "POST", json: protectedIds ? { title, reuse_empty: true, protected: protectedIds.slice(-100) } : title ? { title } : {} });
  if (result.kind !== "response" || !result.ok) return null;
  return ownChatOf((result.body as { chat?: unknown } | null)?.chat);
}

export async function renameOwnChat(chatId: string, title: string): Promise<OwnChat | null> {
  const result = await bffFetch(`${ENDPOINT}/${encodeURIComponent(chatId)}`, { method: "PATCH", json: { title } });
  if (result.kind !== "response" || !result.ok) return null;
  return ownChatOf((result.body as { chat?: unknown } | null)?.chat);
}

export async function archiveOwnChat(chatId: string, archived: boolean): Promise<OwnChat | null> {
  const result = await bffFetch(`${ENDPOINT}/${encodeURIComponent(chatId)}`, { method: "PATCH", json: { archived } });
  if (result.kind !== "response" || !result.ok) return null;
  return ownChatOf((result.body as { chat?: unknown } | null)?.chat);
}

export async function setOwnChatDeletionRequested(chatId: string, requested: boolean): Promise<OwnChat | null> {
  const result = await bffFetch(`${ENDPOINT}/${encodeURIComponent(chatId)}`, {
    method: "PATCH", json: { deletion_requested: requested },
  });
  if (result.kind !== "response" || !result.ok) return null;
  return ownChatOf((result.body as { chat?: unknown } | null)?.chat);
}

/** The chat's first Take or slides give it its project; a chat that has one keeps it. */
export async function giveOwnChatProject(chatId: string, arcId: string): Promise<OwnChat | null> {
  const result = await bffFetch(`${ENDPOINT}/${encodeURIComponent(chatId)}/project`, {
    method: "POST", json: { arc_id: arcId },
  });
  if (result.kind !== "response" || !result.ok) return null;
  return ownChatOf((result.body as { chat?: unknown } | null)?.chat);
}
