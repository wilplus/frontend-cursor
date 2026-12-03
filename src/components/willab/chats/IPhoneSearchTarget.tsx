import { createContext, useContext, useEffect, useRef } from "react";
import { useLoungeThreadCtx } from "../LoungeThreadContext";

export type MessageHit = { id: string; chat: string; text: string; lounge?: boolean };
export const IPhoneSearchTarget = createContext<MessageHit | null>(null);

// The real thread pages its own history. Searching never adds a second copy
// of a message to the conversation or marks a different room as read.
export function IPhoneSearchHistory() {
  const target = useContext(IPhoneSearchTarget);
  return target?.lounge ? <ReadToMessage key={target.chat + target.id} target={target}/> : null;
}
function ReadToMessage({ target }: { target: MessageHit }) {
  const thread = useLoungeThreadCtx();
  const last = useRef("");
  useEffect(() => {
    if (thread.loading || thread.loadingOlder || !thread.hasMore || thread.messages.some(m => m.client_id === target.id)) return;
    const cursor = target.id + "/" + (thread.messages[0]?.client_id ?? "");
    if (cursor === last.current) return;
    last.current = cursor;
    void thread.loadOlder();
  }, [target, thread]);
  return null;
}
