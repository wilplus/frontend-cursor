import { createContext, useContext, useEffect } from "react";
import { useLoungeThreadCtx } from "../LoungeThreadContext";

import type { MessageHit } from "@/services/api/chatMessageSearch";
export type { MessageHit } from "@/services/api/chatMessageSearch";
export const IPhoneSearchTarget = createContext<MessageHit | null>(null);

// The real thread pages its own history. Searching never adds a second copy
// of a message to the conversation or marks a different room as read.
export function IPhoneSearchHistory() {
  const target = useContext(IPhoneSearchTarget);
  return target?.lounge ? <ReadToMessage key={target.chat + target.id} target={target}/> : null;
}
function ReadToMessage({ target }: { target: MessageHit }) {
  const { loading, loadMessage } = useLoungeThreadCtx();
  useEffect(() => {
    if (!loading) void loadMessage?.(target.id, target.chat);
  }, [loading, loadMessage, target.id, target.chat]);
  return null;
}
