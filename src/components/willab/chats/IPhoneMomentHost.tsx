"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useIPhoneChat } from "@/lib/phone/chatSurface";
import { useUiLocale } from "@/components/ui/UiLocaleProvider";
import { keepChatReplyAudio } from "@/lib/willab/voiceNoteOutbox";
import type { CoachMomentReference, fetchCoachMoment } from "@/services/api/coachMoment";
import { transcribeChatAnswer, type SpokenChatAnswer } from "@/services/api/willQuestion";
import IPhoneInlineButton from "./IPhoneInlineButton";
import IPhoneMomentReview from "./IPhoneMomentReview";
import { IPHONE_MOMENT_COPY } from "./iPhoneMomentCopy";

export type ReviewClip = NonNullable<Awaited<ReturnType<typeof fetchCoachMoment>>>;
export type IPhoneMoment = {
  reference: CoachMomentReference;
  clip?: ReviewClip;
  quote?: string;
  feedback?: string | null;
  cue?: string | null;
  takeIndex?: number | null;
  replyId?: string;
  example?: ReactNode;
  onViewSource?: (quote?: string) => void;
  start?: "moment" | "prepare";
};
export type RecordedTry = { id: string; audio: Blob; durationMs: number };
export type SaveMomentTry = (moment: IPhoneMoment, attempt: RecordedTry) => Promise<boolean>;

export async function hearMomentTry(moment: IPhoneMoment, attempt: RecordedTry, owner: string,
  isCurrent: () => boolean): Promise<SpokenChatAnswer | null> {
  const { arc_id, take_session_id, snippet_id } = moment.reference;
  const spoken = await transcribeChatAnswer(attempt.audio, attempt.durationMs, { arcId: arc_id, takeId: take_session_id }, {
    turnId: attempt.id, projectId: arc_id, snippetId: snippet_id, practiceReplyId: moment.replyId,
  });
  if (!spoken?.receipt || !isCurrent()) return null;
  const answer = { ...spoken, audio: attempt.audio, turnId: attempt.id, practiceReplyId: moment.replyId };
  if (!await keepChatReplyAudio(answer, owner) || !isCurrent()) return null;
  return answer;
}

const OpenMoment = createContext<((moment: IPhoneMoment) => void) | null>(null);
export function useOpenIPhoneMoment() { return useContext(OpenMoment); }

export function IPhoneMomentEntry({ moment }: { moment: IPhoneMoment }) {
  const open = useOpenIPhoneMoment();
  const copy = IPHONE_MOMENT_COPY[useUiLocale()];
  if (!open) return null;
  const label = moment.start === "prepare" ? copy.prepare : copy.review;
  return <IPhoneInlineButton appearance="tinted" type="button" className="min-h-11 rounded-full px-4 font-medium"
    onClick={() => open(moment)}>{label}</IPhoneInlineButton>;
}

export default function IPhoneMomentHost({ scope, held, onSave, children }: {
  scope: string; held: boolean; onSave: SaveMomentTry; children: ReactNode;
}) {
  const phone = useIPhoneChat();
  const [active, setActive] = useState<{ scope: string; moment: IPhoneMoment } | null>(null);
  useEffect(() => { setActive(previous => previous?.scope === scope ? previous : null); }, [scope]);
  return <OpenMoment.Provider value={phone ? moment => setActive({ scope, moment }) : null}>
    {children}
    {phone && active?.scope === scope && <IPhoneMomentReview key={[scope, active.moment.reference.take_session_id,
      active.moment.reference.snippet_id].join("/")} moment={active.moment} held={held} onSave={onSave} onClose={() => setActive(null)} />}
  </OpenMoment.Provider>;
}
