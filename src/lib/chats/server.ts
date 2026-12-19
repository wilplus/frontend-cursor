import "server-only";
import { backendFetch } from "@/app/api/_lib/backend";
import { joinLinkInfo, type JoinLinkInfo } from "./joinLink";

/** The join page's read, before anyone signs in: the first name of whose
 *  link it is, or null when the link is wrong, replaced or switched off. */
export async function loadJoinLink(token: string): Promise<JoinLinkInfo | null> {
  try {
    const res = await backendFetch(`/v2/chats/join/${encodeURIComponent(token)}`, { token: null, cache: "no-store" });
    if (!res.ok) return null;
    return joinLinkInfo(await res.json());
  } catch {
    return null;
  }
}
