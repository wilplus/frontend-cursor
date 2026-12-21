"use client";

import MvpChat from "@/components/mvp/MvpChat";
import MembersOnly from "@/components/invite/MembersOnly";

/** /chat — the chat frame. The person records, then sees the bubble and the generated clip. */
export default function ChatPageClient() {
  return (
    <MembersOnly>
      <MvpChat />
    </MembersOnly>
  );
}
