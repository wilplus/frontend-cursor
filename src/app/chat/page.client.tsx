"use client";

import { useEffect, useState } from "react";
import MvpChat from "@/components/mvp/MvpChat";
import VoiceChat from "@/components/voice/VoiceChat";
import MembersOnly from "@/components/invite/MembersOnly";

/** /chat — the voice chat for every signed-in person once the backend opens it; today's chat until then. */
export default function ChatPageClient() {
  return (
    <MembersOnly>
      <ChatChoice />
    </MembersOnly>
  );
}

function ChatChoice() {
  const [pilot, setPilot] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    void fetch("/api/v2/voice/pilot")
      .then((response) => response.json())
      .then((body) => {
        if (active) setPilot(body?.pilot === true);
      })
      .catch(() => {
        if (active) setPilot(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (pilot === null) return null;
  if (pilot) return <VoiceChat />;
  return <MvpChat />;
}
