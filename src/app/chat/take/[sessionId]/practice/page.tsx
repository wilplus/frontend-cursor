"use client";

import MembersOnly from "@/components/invite/MembersOnly";
import PracticeMoments from "@/components/practice/PracticeMoments";

/**
 * One Take's moments and their practice (backend N790 items 3 to 5, N793).
 * The limited chat's part after a Take, on its own page until the new chat
 * replaces today's at /chat.
 */
export default function PracticePage({ params }: { params: { sessionId: string } }) {
  return (
    <MembersOnly>
      <main className="mx-auto w-full max-w-2xl px-5 py-6">
        <PracticeMoments takeId={params.sessionId} />
      </main>
    </MembersOnly>
  );
}
