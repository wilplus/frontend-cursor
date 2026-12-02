/* -------------------------------------------------------------------------- */
/*  labUploadStage — hand a picked file from the Lounge footer to the Lab       */
/*                                                                            */
/*  When the user asks to upload in chat, the footer's record button becomes a  */
/*  file picker. A File can't ride localStorage (not serialisable) and the      */
/*  Lounge → Lab handoff is same-tab + immediate, so a tiny in-memory stash is  */
/*  the right primitive: stage the pick, open the Lab, and the Lab consumes it   */
/*  on mount (take-once). If the Lab never opens, the ref is simply overwritten  */
/*  by the next pick or ignored — nothing leaks across sessions.                */
/* -------------------------------------------------------------------------- */

import type { TalkDraftDetails } from "@/lib/willab/setupDraft";

type LabUpload = { file: File; chatId?: string; setup?: TalkDraftDetails };
let staged: LabUpload | null = null;

/** Stash the file and its chat before opening the Lab. */
export function stageLabUpload(file: File, origin?: Omit<LabUpload, "file">): void {
  staged = { file, ...origin };
}

/** Consume this browser tab's current upload. */
export function takeLabUpload(): LabUpload | null {
  const upload = staged;
  staged = null;
  return upload;
}
