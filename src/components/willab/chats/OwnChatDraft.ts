import { createContext } from "react";
import { bffFetch } from "@/lib/api/bffFetch";

export const OwnChatDraftInput = createContext<(() => void) | undefined>(undefined);

const touched = new Set<string>();
const pending = new Map<string, Set<string>>();
const storageKey = (owner: string) => "willab.pending-draft-input:" + owner;

export function protectedDrafts(owner: string): string[] {
  const ids = new Set(pending.get(owner));
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey(owner)) ?? "[]");
    if (Array.isArray(saved)) for (const id of saved) if (typeof id === "string") ids.add(id);
  } catch { /* The in-memory record also covers private browsing. */ }
  return [...ids];
}

function remember(owner: string, ids: Set<string>) {
  pending.set(owner, ids);
  try {
    if (ids.size) localStorage.setItem(storageKey(owner), JSON.stringify([...ids]));
    else localStorage.removeItem(storageKey(owner));
  } catch { /* The next New chat request also carries the in-memory set. */ }
}

/** Protect an unsent edit before navigation or a racing New chat request. */
export function startOwnChatDraft(owner: string, id: string) {
  const key = owner + "/" + id;
  if (touched.has(key)) return;
  touched.add(key);
  const ids = new Set(protectedDrafts(owner));
  ids.add(id);
  remember(owner, ids);
  void bffFetch("/api/v2/user/own-chats/" + encodeURIComponent(id), {
    method: "PATCH", json: { started: true },
  }).then(response => {
    if (response.kind !== "response" || (!response.ok && response.status !== 404)) return;
    const remaining = new Set(protectedDrafts(owner));
    remaining.delete(id);
    remember(owner, remaining);
  }).catch(() => undefined);
}
