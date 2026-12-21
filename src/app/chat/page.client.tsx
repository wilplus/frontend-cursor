"use client";

import VoiceChat from "@/components/voice/VoiceChat";
import MembersOnly from "@/components/invite/MembersOnly";

/** /chat — the voice chat. The person reads a sentence and records it. */
export default function ChatPageClient() {
  return (
    <MembersOnly>
      <VoiceChat />
    </MembersOnly>
  );
}
