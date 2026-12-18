"use client";

import MvpChat from "@/components/mvp/MvpChat";
import MembersOnly from "@/components/invite/MembersOnly";

/** /chat — the chat frame. A typed message gets one reply. The microphone records. */
export default function ChatPageClient() {
  return (
    <MembersOnly>
      <MvpChat />
    </MembersOnly>
  );
}
