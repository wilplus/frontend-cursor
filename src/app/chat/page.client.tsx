"use client";

import MvpChat from "@/components/mvp/MvpChat";
import MembersOnly from "@/components/invite/MembersOnly";

/** /chat — the chat frame. The person records, then sees the trembling result. */
export default function ChatPageClient() {
  return (
    <MembersOnly>
      <MvpChat />
    </MembersOnly>
  );
}
