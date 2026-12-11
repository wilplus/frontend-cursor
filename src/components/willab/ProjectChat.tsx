"use client";

import { recoveryText } from "./processingCopy";

import { chatActionClass } from "./chats/chatAction";
import { activeSpeakingSetup, chipLabel, coerceSuggestedActions, introductionCompletionBody, offersInChatMoment, setupVisibleActions, takeInvitationMic, takeMicIsReady } from "./loungePrompts";
import { coachMomentFromMetadata } from "@/services/api/coachMoment";
import { fetchSessionReadout } from "@/services/api/sessionReadout";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject, type RefObject } from "react";
import { fetchTrainings, type TrainingArc, type TrainingTake } from "@/services/api/trainings";
import {
  newestStamp,
  stampLoungeMessage,
  type LoungeMessage,
} from "@/services/api/loungeMessages";
import type { LoungeMessageDraft } from "@/services/api/loungeMessages";
import { keepChatReplyAudio, outboxOwner } from "@/lib/willab/voiceNoteOutbox";
import type { ChatQueryResponse } from "@/services/api/chatQuery";
import { postWillQuestion, transcribeChatAnswer, type SpokenChatAnswer } from "@/services/api/willQuestion";
import {
  CHAT_FAILURE_BODY,
  includeSavedRecordingTakes,
  messagesForProject,
  isPersistedTerminalReplay,
  isReplayedTerminalReply,
  offersNextTake,
  openProjectQuestion,
  orderedProjectMessages,
  projectConversationHistory,
  projectTimeline,
  typedProjectTurnMetadata,
} from "@/lib/willab/projectChat";
import {
  retryIdealTextGeneration,
  retryLabProcessing,
} from "@/services/api/labRecording";
import {
  clearProcessingTake,
  readProcessingTake,
  writeProcessingTake,
  type ProcessingTake,
} from "@/lib/willab/processingTake";
import { useLoungeThreadCtx } from "./LoungeThreadContext";
import { useOwnChatForProject } from "./chats/loungePlace";
import { useChatTurnOutbox, type PendingChatTurn } from "./useChatTurnOutbox";
import { ChatTurnRetry } from "./ChatTurnRetry";
import ChatTakeRecording, { ChatTakeReadoutProvider, type ChatPracticeMoment } from "./chats/ChatTakeRecording";
import TypingDots, { ChatRecordingStatus } from "./TypingDots";
import { PendingRecordingBubbles, RecordingProcessingBubble } from "./ProjectRecordingBubbles";
import ProcessingResumeOverlay from "./ProcessingResumeOverlay";
import { automaticFeedbackRows, useAutomaticTakeFeedback } from "./useAutomaticTakeFeedback";
import { sendBoundTremble, useTrembleSupport } from "./useTrembleSupport";
import { boundMicLabel, isBoundTremble, micIsTrying } from "@/services/api/trembleSupport";
import type { PendingProjectTake } from "./usePendingProjectTakes";
import WillQuestionBubble, { SOMETHING_ELSE } from "./WillQuestion";
import { LetterCircle } from "./chats/ChatList";
import { TopBar } from "./chats/TopBar";
import { useBackDismiss } from "./useBackDismiss";
import { useUserId } from "./useUserId";
import { refreshLiveIdealDoc } from "./ReportCard";
import { clearPracticeResume } from "@/lib/willab/practiceResume";
import { keepNextTakeShare } from "@/lib/willab/nextTakeShare";
import { WILLAB_CONTENT_RAIL } from "@/lib/willab/layout";
import { useEarlierChatMessages, useKeepPlaceAbove, usePinThreadBottom } from "./usePinThreadBottom";
import TakeReview, { InlineTakeIdealText, REVIEW_STEPS, type ReviewExit, type ReviewFocus, type TakeReviewTarget } from "./TakeReview";
import { ConversationBubble, conversationBubbleClass, TakeConversation } from "./chats/TakeConversation";
import { useComposerVoice } from "./chats/useComposerVoice";
import { chatPractice as practicePlan, ChatPracticeContext, useChatPractice } from "./chats/ChatPractice";
import IPhoneMomentHost, { hearMomentTry, type SaveMomentTry } from "./chats/IPhoneMomentHost";
import type { CoachMomentReference } from "@/services/api/coachMoment";
import RecordNextTakeLink, { recordNextTakeLabel } from "./chats/RecordNextTakeLink";
import { useUiLocale } from "@/components/ui/UiLocaleProvider";
import { uiText } from "@/lib/uiLocale";
import { isTakeExchangeMessage, offersIdealText, readyForReview, takeSessionOf, withProjectChatPlacement } from "@/lib/willab/takeExchange";
import { useHumanCoachReviewRows } from "./chats/useHumanCoachReviewRows";
import { readReviewRuns, type ReviewRuns } from "@/services/api/takeReview";
import ClipReplyContext, { useClipReplyContext } from "./chats/ClipReplyContext";
import ChatComposer, { type ComposerFileAction } from "./chats/ChatComposer";
import { validateAudioUpload } from "./audioUploadValidation";
import { useUpdateSlides } from "./UpdateSlides";
import { SpeakingDeadlineAction } from "./SpeakingDeadlineAction";
import { IntroductionOutcome, SpeakingIntroChoices } from "./SpeakingIntroChoices";
import { ChatScroll, useWorkspaceSidebar } from "./chats/ChatWorkspace";
import { scrollWithinProject } from "./walk/InlineWalkHost";
import TakeConversationMessage, { hasTakeReplyContent } from "./chats/TakeConversationMessage";
import CoachWordingCard, { linkedSavedWordings } from "./CoachWordingCard";
import { isRetiredCoachScheduling, withoutCoachTranscriptFooter } from "./willabHelpers";

type PendingTapTurn = {
  question: LoungeMessage;
  user: LoungeMessage;
  phase: "sending" | "send_failed";
};

function latestTypedAnswer(outbox: ReturnType<typeof useChatTurnOutbox>): PendingTapTurn | null {
  const turn = outbox.turns.at(-1);
  if (!turn?.question) return null;
  return { user: turn.user, question: turn.question, phase: outbox.isSending(turn) ? "sending" : "send_failed" };
}

function projectTurnKey(
  visibleMessages: readonly LoungeMessage[],
  pendingAnswer: PendingTapTurn | null,
  pendingTyped: PendingTapTurn | null,
  sending: boolean,
): string {
  let state = "idle";
  if (pendingTyped && pendingTyped.phase !== "sending") state = pendingTyped.phase;
  else if (sending) state = "thinking";
  return [
    visibleMessages.at(-1)?.client_id ?? "empty",
    pendingAnswer?.user.client_id ?? "settled",
    state,
  ].join(":");
}

function useProjectChatScroll(
  scrollRef: RefObject<HTMLDivElement | null>,
  projectId: string,
  turnKey: string,
) {
  const didInitScrollRef = useRef(false);
  const scrollControls = usePinThreadBottom(scrollRef, turnKey, false, didInitScrollRef);
  useEffect(() => {
    didInitScrollRef.current = true;
    const element = scrollRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [projectId, scrollRef]);
  return scrollControls;
}

function ProjectChatTurnError({ pendingTap }: { pendingTap: PendingTapTurn | null }) {
  if (pendingTap?.phase !== "send_failed") return null;
  return (
    <div
      data-project-chat-error
      role="alert"
      className="mr-auto max-w-[86%] whitespace-pre-wrap rounded-[18px] bg-muted px-4 py-2.5 text-[15px] leading-relaxed text-foreground"
    >
      {CHAT_FAILURE_BODY}
    </div>
  );
}

function PendingProjectAnswer({
  pending,
  visibleMessages,
}: {
  pending: PendingTapTurn | null;
  visibleMessages: readonly LoungeMessage[];
}) {
  if (!pending || visibleMessages.some((message) => message.client_id === pending.user.client_id)) {
    return null;
  }
  return (
    <div
      data-project-pending-answer
      className="ml-auto max-w-[86%] whitespace-pre-wrap rounded-[18px] bg-primary px-4 py-2.5 text-[15px] leading-relaxed text-primary-foreground"
    >
      {pending.user.body}
    </div>
  );
}

type AcceptedProjectTake = {
  sessionId: string;
  takeIndex: number | null;
};

function replyBody(response: ChatQueryResponse, messages: readonly LoungeMessage[]): string {
  const bubbles = response.bubbles?.map((bubble) => bubble.trim()).filter(Boolean) ?? [];
  const answer = bubbles.length > 0 ? bubbles.join("\n\n") : response.answer?.trim() ?? "";
  if (!answer || isReplayedTerminalReply(answer, messages, response)) throw new Error("Missing contextual reply");
  return answer;
}

function projectVersion(project: TrainingArc): string {
  return JSON.stringify([project.takeCount, project.takes, project.practiceCoverage]);
}

/** Protect the Take that just settled from an out-of-order project list response. */
function keepSettledTake(incoming: TrainingArc, current: TrainingArc, session: string | null): TrainingArc {
  if (!session || incoming.arcId !== current.arcId) return incoming;
  const kept = current.takes.find((take) => take.sessionId === session && readyForReview(take));
  const listed = incoming.takes.find((take) => take.sessionId === session);
  if (!kept || (listed && readyForReview(listed))) return incoming;
  const takes = [...incoming.takes.filter((take) => take.sessionId !== session),
    listed ? { ...kept, ...listed, reviewAvailable: true } : kept].sort((a, b) => a.takeIndex - b.takeIndex);
  return { ...incoming, takes, takeCount: Math.max(incoming.takeCount, kept.takeIndex, takes.length) };
}

async function readSavedTake(project: TrainingArc, expected: string | null, messages: readonly LoungeMessage[]) {
  const saved = project.takes.find((take) => take.sessionId === expected);
  if (!saved || !messages.some((row) => row.kind === "recording_summary" && takeSessionOf(row) === expected)) return null;
  const result = await fetchSessionReadout(saved.sessionId);
  return result?.state && ["readout_ready", "review_pending", "insights_ready"].includes(result.state)
    ? { ...saved, reviewAvailable: true } : null;
}

function useProjectRecordingLifecycle({
  project,
  ownChatId,
  userId,
  thread,
  recordingInProgress,
  handoffTake,
  onRecordingSettled,
}: {
  project: TrainingArc;
  ownChatId: string | null;
  userId: string | null;
  thread: ReturnType<typeof useLoungeThreadCtx>;
  recordingInProgress: boolean;
  handoffTake: string | null;
  onRecordingSettled?: () => void;
}) {
  const [liveProject, setLiveProject] = useState(project);
  const [recordingActive, setRecordingActive] = useState(recordingInProgress || handoffTake !== null);
  const [freshReview, setFreshReview] = useState<TrainingTake | null>(null);
  const [processingMarker, setProcessingMarker] = useState<ProcessingTake | null>(null);
  const [retrying, setRetrying] = useState(false);
  const threadRef = useRef(thread);
  const settledCallback = useRef(onRecordingSettled);
  settledCallback.current = onRecordingSettled;
  const candidateSessionRef = useRef<string | null>(null);
  const settledSession = useRef<string | null>(null);
  const returnToReview = useRef(recordingInProgress || handoffTake !== null);
  threadRef.current = thread;
  const snapshot = liveProject.arcId === project.arcId ? liveProject : project;
  const activeProject = useMemo(() => includeSavedRecordingTakes(snapshot,
    messagesForProject(thread.messages, snapshot.arcId, ownChatId)), [snapshot, thread.messages, ownChatId]);
  const projectRef = useRef(activeProject);
  projectRef.current = activeProject;

  useEffect(() => {
    setLiveProject((current) => keepSettledTake(project, current, settledSession.current));
  }, [project]);

  useEffect(() => {
    const incoming = handoffTake !== null && handoffTake !== settledSession.current;
    if (incoming) returnToReview.current = true;
    setRecordingActive(recordingInProgress || incoming);
  }, [recordingInProgress, handoffTake]);

  useEffect(() => {
    const sync = () => {
      const marker = readProcessingTake(userId);
      if (marker?.arcId === activeProject.arcId && marker.sessionId !== settledSession.current) {
        setProcessingMarker(marker);
        setRecordingActive(true);
      } else if (!recordingActive) {
        setProcessingMarker(null);
      }
    };
    sync();
    window.addEventListener("storage", sync);
    if (!recordingActive) {
      return () => window.removeEventListener("storage", sync);
    }
    const id = window.setInterval(sync, 500);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("storage", sync);
    };
  }, [activeProject.arcId, recordingActive, userId]);

  useEffect(() => {
    if (!recordingActive) {
      candidateSessionRef.current = null;
      return;
    }
    let active = true;
    let reading = false;
    async function refresh() {
      const project = projectRef.current;
      const next = (await fetchTrainings({ force: true }))?.find((candidate) => candidate.arcId === project.arcId);
      if (!active) return;
      const latest = next?.takes.at(-1);
      if (latest && !project.takes.some((take) => take.sessionId === latest.sessionId)) {
        candidateSessionRef.current ??= latest.sessionId;
      }
      if (next) setLiveProject((current) => {
        const merged = keepSettledTake(next, current, settledSession.current);
        return projectVersion(current) === projectVersion(merged) ? current : merged;
      });

      const expected = handoffTake ?? processingMarker?.sessionId ?? candidateSessionRef.current;
      const completed = next?.takes.find((take) => take.sessionId === expected && readyForReview(take))
        ?? await readSavedTake(project, expected, threadRef.current.messages);
      if (!active || !completed || completed.sessionId === settledSession.current) return;
      settledSession.current = completed.sessionId;
      setLiveProject((current) => keepSettledTake(current, { ...project, takes: [completed] }, completed.sessionId));
      if (returnToReview.current) setFreshReview(completed);
      returnToReview.current = false;
      clearProcessingTake(userId, completed.sessionId);
      setRecordingActive(false);
      setProcessingMarker(null);
      refreshLiveIdealDoc(project.arcId);
      settledCallback.current?.();
      await Promise.resolve(threadRef.current.reload()).catch(() => undefined);
    }
    function poll() {
      if (reading) return;
      reading = true;
      void refresh().catch(() => undefined).finally(() => { reading = false; });
    }
    poll();
    const id = window.setInterval(poll, 2_000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [activeProject.arcId, handoffTake, processingMarker?.sessionId, recordingActive, userId]);

  const failed =
    recordingActive &&
    (processingMarker?.status === "failed" ||
      processingMarker?.status === "failed_ideal_text_unconfirmed");

  async function retryProcessing(): Promise<void> {
    const marker = processingMarker;
    if (!marker || retrying) return;
    setRetrying(true);
    const restarted = await (
      marker.status === "failed_ideal_text_unconfirmed"
        ? retryIdealTextGeneration(marker.sessionId)
        : retryLabProcessing(marker.sessionId)
    ).catch(() => false);
    if (restarted) {
      returnToReview.current = true;
      const now = Date.now();
      const next: ProcessingTake = {
        ...marker,
        projectChat: true,
        status: "processing",
        phase: "analysis",
        startedAt: now,
        phaseStartedAt: now,
        progress: { stage: "processing_recording", percent: 0 },
      };
      writeProcessingTake(userId, next);
      setProcessingMarker(next);
      setRecordingActive(true);
    }
    setRetrying(false);
  }

  return {
    activeProject,
    freshReview,
    failed,
    processingMarker,
    recordingActive,
    retrying,
    retryProcessing,
    startRecording: () => {
      candidateSessionRef.current = null;
      returnToReview.current = true;
      setRecordingActive(true);
    },
  };
}

function useProjectPracticeHistory(project: TrainingArc, messages: readonly LoungeMessage[]) {
  const [runs, setRuns] = useState<ReviewRuns>({});
  const [refresh, setRefresh] = useState(0);
  const enabled = project.takes.some(readyForReview);
  const receipts = messages.filter((message) =>
    message.kind === "walk_step" && message.role === "user" &&
    message.metadata?.arc_id === project.arcId &&
    (message.metadata?.step === "tempo:try" || String(message.metadata?.step).startsWith("try:")),
  ).length;
  useEffect(() => {
    if (!enabled) return;
    let current = true;
    void readReviewRuns(project.arcId).then((result) => {
      if (current && result) setRuns(result);
    }).catch(() => undefined);
    return () => { current = false; };
  }, [project.arcId, enabled, receipts, refresh]);
  return { runs, refreshRuns: () => setRefresh((n) => n + 1) };
}

function ProjectReviewContext({ target, onClear }: {
  target: TakeReviewTarget; onClear: () => void;
}) {
  const pl = useUiLocale() === "pl";
  const slide = target.focus.slide_index;
  return <div className="flex min-w-0 flex-1 items-center gap-2 border-l-2 border-border pl-3 text-xs text-muted-foreground">
    <span className="min-w-0 flex-1">
      <span className="block font-medium">Take {target.take.takeIndex}{slide === undefined ? "" : ` · Slide ${slide + 1}`}</span>
      {target.quote ? <span className="block truncate">{target.quote}</span> : null}
    </span>
    <button type="button" aria-label={pl ? "Wyczyść kontekst odpowiedzi" : "Clear review context"}
      className="size-11 shrink-0" onClick={onClear}>×</button>
  </div>;
}

export function ProjectChatHeader({ project, onBack }: {
  project: TrainingArc; onBack?: () => void;
}) {
  return <TopBar circle={<LetterCircle id={project.arcId} name={project.topic} size={36} />}
    title={project.topic} onBack={onBack} ownChat />;
}

function samePending(
  turn: PendingChatTurn, answer: string, take: string | undefined, question: LoungeMessage | null, focus: ReviewFocus | undefined,
  clipReference: "selected" | "cleared" | undefined,
): boolean {
  return !turn.user.metadata?.will_voice && turn.request.question === answer && turn.request.sessionId === take &&
    turn.question?.client_id === question?.client_id &&
    turn.request.presentationContext?.clip_reference === clipReference &&
    JSON.stringify(turn.request.presentationContext?.review_focus) === JSON.stringify(focus);
}

function typedQuestionTarget(project: TrainingArc, active: LoungeMessage | null, target: TakeReviewTarget | null, retry?: PendingChatTurn) {
  const focus = retry ? retry.request.presentationContext?.review_focus : target?.focus;
  const question = retry ? retry.question : focus ? null : active;
  const take = retry?.request.sessionId ?? target?.take.sessionId ?? question?.metadata?.take_session_id ??
    project.takes.at(-1)?.sessionId;
  return { focus, question, take: typeof take === "string" ? take : undefined };
}

function supportReady(ownChatId: string | null, loading: boolean, recording: boolean) {
  return Boolean(ownChatId) && !loading && !recording;
}

function practiceForComposer(practice: ReturnType<typeof useChatPractice>, cleared: boolean) {
  return cleared ? { recordReady: practice.recordReady } : {
    ready: practice.ready, recordReady: practice.recordReady,
    practiceReplyId: practice.replyId, onStream: practice.listen,
  };
}

function guidedPracticeCue(messages: readonly LoungeMessage[], project: TrainingArc) {
  const reply = messages.findLast((row) => row.role === "bot" && row.metadata?.live_opening !== true &&
    row.metadata?.automatic_take_feedback !== "strength" &&
    (row.kind === "text" || (row.kind === "walk_step" && row.metadata?.live_take_feedback === true)));
  if (!reply) return null;
  const newestTakeAt = project.takes.at(-1)?.createdAt;
  if (newestTakeAt && Date.parse(newestTakeAt) > Date.parse(reply.client_created_at)) return null;
  const reference = coachMomentFromMetadata(reply.metadata?.coach_moment);
  if (reference?.arc_id !== project.arcId || !project.takes.some((take) => take.sessionId === reference.take_session_id)) return null;
  const aiPractice = practicePlan(reply)?.tool === "ai_audio" && reference.playback === true;
  if (!offersInChatMoment(reference) && !aiPractice) return null;
  return { reference, ...(aiPractice ? { replyId: reply.client_id } : {}) };
}

function projectPracticeControls(
  ownChatId: string | null, setup: Record<string, unknown> | undefined,
  project: TrainingArc, messages: readonly LoungeMessage[], cuePaused: boolean,
) {
  const canFinishPractice = Boolean(ownChatId && setup?.coaching_started === true && setup.step === "practice" &&
    !Object.hasOwn(setup, "readiness_after") && project.takeCount > 0);
  return { canFinishPractice, cue: canFinishPractice && !cuePaused ? guidedPracticeCue(messages, project) : null };
}

function ordinaryTimeline(timeline: readonly LoungeMessage[], reviewedTakes: ReadonlySet<string>) {
  return timeline.filter((row) => !row.metadata?.automatic_take_feedback &&
    (!isTakeExchangeMessage(row) || !reviewedTakes.has(takeSessionOf(row) ?? "")));
}

function questionInTakeView(
  active: LoungeMessage | null, review: TakeReviewTarget | null, reviewed: ReadonlySet<string>,
) {
  const questionTake = takeSessionOf(active ?? {});
  if (review) return questionTake === review.take.sessionId ? active : null;
  return reviewed.has(questionTake ?? "") ? null : active;
}

function leaveAfterSave(exit: ReviewExit | null, action: () => void) {
  if (exit) exit(action);
  else action();
}

function idealOfferTake(message: LoungeMessage | undefined, takes: readonly TrainingTake[]) {
  if (!message || message.role !== "bot" || !offersIdealText(message)) return undefined;
  const take = takeSessionOf(message);
  return takes.find((item) => item.sessionId === take);
}

function placementForTurn(
  review: TakeReviewTarget | null,
  focus: TakeReviewTarget | null,
  question: LoungeMessage | null,
) {
  return {
    take_exchange: Boolean(review || question),
    live_take_feedback: Boolean(review?.live || focus?.live || focus?.focus.step === "ideal"),
  };
}

function takePreview(messages: readonly LoungeMessage[]): string | null {
  const feedback = messages.filter((message) =>
    message.role === "bot" && isTakeExchangeMessage(message) && message.body.trim(),
  );
  return feedback.find((message) => message.kind === "walk_step" &&
    ["praise", "best", "fix", "tempo:open"].includes(String(message.metadata?.step)))?.body ??
    feedback[0]?.body ?? null;
}

function ProjectProcessingStatus({ active, failed, retrying, marker, onRetry }: {
  active: boolean;
  failed: boolean;
  retrying: boolean;
  marker: ProcessingTake | null;
  onRetry: () => void;
}) {
  const locale = useUiLocale();
  const [waitOpenedAt, setWaitOpenedAt] = useState<number | null>(null);
  useEffect(() => {
    if (!active || failed) setWaitOpenedAt(null);
  }, [active, failed]);
  if (failed) return (
    <div data-processing-error role="alert"
      className="mr-auto flex max-w-[88%] flex-col gap-2 rounded-[16px] bg-destructive/10 px-3 py-2 text-[14px] leading-[1.45] text-destructive">
      <span>{recoveryText(locale, "We couldn't finish preparing your feedback.")}</span>
      <button type="button" disabled={retrying} onClick={onRetry}
        className={`self-start ${chatActionClass}`}>
        {recoveryText(locale, retrying ? "Trying again…" : "Try processing again")}
      </button>
    </div>
  );
  if (!active) return null;
  return <>
    <RecordingProcessingBubble onOpen={() => setWaitOpenedAt(Date.now())} />
    {waitOpenedAt !== null ? <ProcessingResumeOverlay progress={marker?.progress ?? null}
      phase={marker?.phase} cycleStartedAt={marker?.startedAt ?? waitOpenedAt} phaseStartedAt={marker?.phaseStartedAt}
      onClose={() => setWaitOpenedAt(null)} /> : null}
  </>;
}

export default function ProjectChat({
  project,
  recordingInProgress = false,
  handoffTake = null,
  pendingRecording,
  onOpenPendingRecording,
  initialReview = null,
  beforeLeaveRef,
  initialDraft = "",
  onDraftChange,
  onBack,
  onRecord,
  onRecordingSettled,
}: {
  project: TrainingArc;
  /** Set when this chat returns from its own recorder. It bridges the short
   *  gap before the accepted Take has a session/processing marker. */
  recordingInProgress?: boolean;
  handoffTake?: string | null;
  pendingRecording?: PendingProjectTake;
  onOpenPendingRecording?: (take: PendingProjectTake) => void;
  initialReview?: TakeReviewTarget | null;
  beforeLeaveRef?: MutableRefObject<ReviewExit | null>;
  initialDraft?: string;
  onDraftChange?: (draft: string) => void;
  onBack: () => void;
  onRecord: (project: TrainingArc, file?: File, chatId?: string) => void;
  onRecordingSettled?: () => void;
}) {
  const workspace = useWorkspaceSidebar();
  const locale = useUiLocale();
  const [uploadError, setUploadError] = useState<string | null>(null);
  const reviewExit = useRef<ReviewExit | null>(null);
  const documentExit = useRef<ReviewExit | null>(null);
  const leavingReview = useCallback((action: () => void) =>
    leaveAfterSave(reviewExit.current, () => leaveAfterSave(documentExit.current, action)), []);
  const [openedIdealReply, setOpenedIdealReply] = useState<string | null>(null);
  const back = () => leavingReview(onBack);
  useBackDismiss(back);
  const userId = useUserId();
  const thread = useLoungeThreadCtx();
  const ownChatId = useOwnChatForProject(project.arcId);
  const {
    activeProject,
    freshReview,
    failed,
    processingMarker,
    recordingActive,
    retrying,
    retryProcessing,
    startRecording,
  } = useProjectRecordingLifecycle({
    project,
    ownChatId,
    userId,
    thread,
    recordingInProgress,
    handoffTake,
    onRecordingSettled,
  });
  const [takeReview, setTakeReview] = useState<TakeReviewTarget | null>(initialReview);
  const [recordingDock, setRecordingDock] = useState<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!beforeLeaveRef) return;
    beforeLeaveRef.current = (action) => {
      if (recordingDock?.querySelector("[data-chat-capture]")) {
        recordingDock.querySelector<HTMLButtonElement>("[data-chat-mic]")?.focus();
      } else leavingReview(action);
    };
    return () => { beforeLeaveRef.current = null; };
  }, [beforeLeaveRef, leavingReview, recordingDock]);
  const [askTarget, setAskTarget] = useState<TakeReviewTarget | null>(null);
  const [reviewedMoment, setReviewedMoment] = useState<ChatPracticeMoment | null>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const reviewFocusRef = useRef<TakeReviewTarget | null>(null);
  const slides = useUpdateSlides(activeProject.arcId, {
    hasDeck: activeProject.takes.some((take) => take.hasSlides), takeCount: activeProject.takeCount,
  });
  const { runs, refreshRuns } = useProjectPracticeHistory(activeProject, thread.messages);
  const [draft, setDraft] = useState(initialDraft);
  useEffect(() => { onDraftChange?.(draft); }, [draft, onDraftChange]);
  const [sendingHere, setSending] = useState(false);
  const [typingQuestion, setTypingQuestion] = useState<string | null>(null);
  const outbox = useChatTurnOutbox(thread, userId, JSON.stringify(["project", activeProject.arcId]));
  const sending = outbox.busy(sendingHere);
  const pendingTyped = latestTypedAnswer(outbox);
  const sendingRef = useRef(false);
  const [pendingTap, setPendingTap] = useState<PendingTapTurn | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const messages = useMemo(
    () => withProjectChatPlacement(orderedProjectMessages(outbox.messages, activeProject.arcId, ownChatId)).filter(
      (message) => !isRetiredCoachScheduling(message) && !isPersistedTerminalReplay(message, thread.messages),
    ),
    [outbox.messages, thread.messages, activeProject.arcId, ownChatId],
  );
  const latestSetupMessage = messages.findLast((message) =>
    message.role === "bot" && message.metadata?.speaking_setup);
  const latestSetupPrompt = latestSetupMessage?.client_id;
  const latestSetup = activeSpeakingSetup(latestSetupMessage?.metadata?.speaking_setup as Record<string, unknown> | undefined);
  const linkedWording = linkedSavedWordings(messages);
  const chatPractice = useChatPractice(messages, activeProject.arcId);
  const visibleMessages = messages.filter(
    (message) => !["walk_step", "ideal_text", "recording_summary", "feedback", "transcript_ready"].includes(message.kind),
  );
  const question = openProjectQuestion(messages);
  const failedTurns = new Map(outbox.turns.filter((t) => !outbox.isSending(t)).map((t) => [t.user.client_id, t]));
  const pendingAnswer = pendingTyped ?? pendingTap;
  const activeQuestion = question ?? pendingAnswer?.question ?? null;
  const clipReply = useClipReplyContext(messages, JSON.stringify([userId, activeProject.arcId]));
  const { canFinishPractice, cue } = projectPracticeControls(
    ownChatId, latestSetup, activeProject, messages, clipReply.cleared || recordingActive,
  );
  const reviewContext = askTarget ?? (clipReply.cleared ? null : takeReview);
  const guidedScope = cue ? [cue.reference.take_session_id, cue.reference.snippet_id, cue.replyId] : null;
  const voiceScope = JSON.stringify([userId, activeProject.arcId, guidedScope ?? reviewContext?.take.sessionId,
    cue ? null : reviewContext?.focus, clipReply.cleared]);
  const currentVoiceScope = useRef(voiceScope);
  currentVoiceScope.current = voiceScope;
  const voice = useComposerVoice({
    enabled: thread.signedIn,
    held: sending || !outbox.ready,
    maxSeconds: 120,
    label: boundMicLabel(micIsTrying(cue, chatPractice.replyId, messages), locale, "Record your answer"),
    prepareOnStop: true,
    ...(cue ? { ready: true, practiceReplyId: cue.replyId } : practiceForComposer(chatPractice, clipReply.cleared)),
    scope: voiceScope,
    onSend: async (audio, duration, turnId, practiceReplyId) => {
      if (!outbox.isCurrent()) return false;
      const source = practiceReplyId
        ? coachMomentFromMetadata(messages.find((row) => row.client_id === practiceReplyId)?.metadata?.coach_moment)
        : null;
      const captured = turnTarget(undefined, source, cue?.reference);
      const take = captured.take ? { arcId: activeProject.arcId, takeId: captured.take } : undefined;
      const spoken = await transcribeChatAnswer(audio, duration, take, {
        turnId, projectId: activeProject.arcId, snippetId: captured.focus?.snippet_id,
        ...(practiceReplyId ? { practiceReplyId } : {}),
      });
      if (!spoken?.receipt || !turnId || !userId || !outbox.isCurrent() || currentVoiceScope.current !== voiceScope) return false;
      return answerText(undefined, { ...spoken, turnId, audio, practiceReplyId }, captured);
    },
  });
  const typingAnswer = activeQuestion !== null && typingQuestion === activeQuestion.client_id;
  const questionMeta = activeQuestion?.metadata ?? {};
  const chips = Array.isArray(questionMeta.chips)
    ? questionMeta.chips.filter((chip): chip is string => typeof chip === "string" && chip.length > 0)
    : [];
  const recordingTakes = [...activeProject.takes].sort(
    (a, b) => a.takeIndex - b.takeIndex,
  );
  const reviewedTakeIds = new Set(recordingTakes.filter(readyForReview).map((take) => take.sessionId));
  const humanCoachRows = useHumanCoachReviewRows(activeProject, thread.signedIn);
  const timeline = humanCoachRows.length
    ? orderedProjectMessages([...visibleMessages, ...humanCoachRows]
        .sort((a, b) => a.client_created_at.localeCompare(b.client_created_at)), activeProject.arcId, ownChatId)
    : visibleMessages;
  const ordinaryMessages = ordinaryTimeline(timeline, reviewedTakeIds);
  async function rememberOpening(draft: LoungeMessageDraft) {
    if (!userId || (await outboxOwner())?.id !== userId || !outbox.isCurrent()) return;
    const pending = thread.appendRecoverable(draft);
    if (!await pending.stored && !await pending.retry()) throw new Error("Take feedback could not be saved");
  }
  useAutomaticTakeFeedback(activeProject, recordingTakes.at(-1), messages, rememberOpening,
    Boolean(ownChatId) && !thread.loading, recordingActive);
  const latestTake = recordingTakes.at(-1);
  useTrembleSupport(activeProject.arcId, latestTake?.sessionId, latestTake?.takeIndex, messages, rememberOpening,
    supportReady(ownChatId, thread.loading, recordingActive));
  useEffect(() => {
    if (freshReview && !ownChatId) leavingReview(() => setTakeReview({ take: freshReview, focus: { step: "feedback" }, live: true }));
  }, [freshReview, leavingReview, ownChatId]);
  const keepPlace = useKeepPlaceAbove(scrollRef, timeline[0]?.client_id ?? null);
  useEarlierChatMessages(scrollRef, thread.olderCursor, thread.loadOlder, keepPlace, activeProject.arcId);
  const { pin: pinBottom, unpin } = useProjectChatScroll(
    scrollRef,
    activeProject.arcId,
    [projectTurnKey(timeline, pendingAnswer, pendingTyped, sending),
      recordingTakes.at(-1)?.sessionId, freshReview?.sessionId, messages.findLast((row) => row.metadata?.automatic_take_feedback)?.client_id].join(":"),
  );


  async function answerChip(choice: string): Promise<void> {
    const take = questionMeta.take_session_id;
    if (sending || !activeQuestion || typeof take !== "string") return;
    const optimistic = stampLoungeMessage({
      role: "user",
      kind: "text",
      body: choice,
      metadata: {
        arc_id: activeProject.arcId,
        take_session_id: take,
        will_question_step: "answer",
      },
    }, newestStamp(messages));
    setPendingTap({ question: activeQuestion, user: optimistic, phase: "sending" });
    setSending(true);
    pinBottom();
    try {
      const accepted = await postWillQuestion(activeProject.arcId, take, choice);
      if (!accepted) throw new Error("Will question was not accepted");
      await thread.reload();
      setPendingTap(null);
    } catch {
      const durable = thread.appendRecoverable({
        role: "user",
        kind: "text",
        body: choice,
        metadata: optimistic.metadata,
      });
      setPendingTap({
        question: activeQuestion,
        user: durable.message,
        phase: "send_failed",
      });
    } finally {
      setSending(false);
    }
  }

  async function answerChoice(choice: string): Promise<void> {
    if (choice === SOMETHING_ELSE) {
      setDraft("");
      setTypingQuestion(activeQuestion?.client_id ?? null);
      return;
    }
    await answerChip(choice);
  }

  function turnTarget(retry?: PendingChatTurn, practice?: CoachMomentReference | null, guided?: CoachMomentReference) {
    const review = reviewContext;
    if (guided) return { focus: { step: "practise", snippet_id: guided.snippet_id } satisfies ReviewFocus,
      question: null, take: guided.take_session_id, review: null, target: null, clipReference: "selected" as const };
    if (practice) {
      const take = practice.take_session_id;
      const focus: ReviewFocus = { step: "practise", snippet_id: practice.snippet_id };
      return { focus, question: null, take, review: review?.take.sessionId === take ? review : null,
        target: null, clipReference: undefined };
    }
    const questionInView = questionInTakeView(activeQuestion, review, reviewedTakeIds);
    const documentTake = idealOfferTake(ordinaryMessages.find((row) => row.client_id === openedIdealReply), recordingTakes);
    const idealFocus: TakeReviewTarget | null = documentTake ? { take: documentTake, focus: { step: "ideal" } } : null;
    const clipReference = retry ? retry.request.presentationContext?.clip_reference
      : askTarget?.focus.snippet_id ? "selected" : clipReply.cleared ? "cleared" : undefined;
    const target = askTarget ?? (questionInView || clipReference === "cleared" ? null
      : reviewFocusRef.current ?? takeReview ?? idealFocus);
    return { ...typedQuestionTarget(activeProject, questionInView, target, retry), review, target, clipReference };
  }

  function beginTypedTurn(
    answer: string, captured: ReturnType<typeof turnTarget>, spoken?: SpokenChatAnswer, hasAudio = false,
  ) {
    const { focus, question, take, review, target, clipReference } = captured;
    const arc = activeProject.arcId;
    const scope = { arcId: arc, takeSessionId: take, questionClientId: question?.client_id ?? "", place: "speaking" };
    const focusMetadata = focus ? { review_focus: focus } : {};
    const placement = placementForTurn(review, target ?? null, question);
    resumeLiveFeedback(placement.live_take_feedback);
    const pendingIds = new Set(outbox.turns.map((t) => t.user.client_id));
    return outbox.begin(spoken ? answer : draft, {
      role: "user", kind: "text", body: answer, clientId: spoken?.turnId, metadata: {
        ...typedProjectTurnMetadata({ ...scope, role: "answer" }),
        ...placement,
        ...focusMetadata,
        ...(clipReference === "selected" ? { clip_reference_explicit: true } : {}),
        ...(spoken ? { will_voice: true, duration_ms: spoken.durationMs, ...(hasAudio ? { voice_clip: true } : {}) } : {}),
        ...(spoken?.practiceReplyId ? { chat_practice_reply_id: spoken.practiceReplyId } : {}),
      },
    }, question, {
      question: answer, history: projectConversationHistory(messages.filter((m) => !pendingIds.has(m.client_id)), arc),
      historySource: "screen", projectId: arc, sessionId: take, place: "speaking", persist: thread.signedIn,
      voiceReceipt: spoken?.receipt,
      presentationContext: {
        has_current_project: true, completed_takes: Math.max(activeProject.takeCount, activeProject.takes.length),
        has_pdf: activeProject.takes.some((t) => t.hasSlides),
        ...placement,
        ...focusMetadata,
        ...(clipReference ? { clip_reference: clipReference } : {}),
      },
    });
  }

  async function deliverTypedTurn(turn: PendingChatTurn) {
    const scope = { arcId: activeProject.arcId, takeSessionId: turn.request.sessionId ?? undefined,
      questionClientId: turn.question?.client_id ?? "", place: "speaking" };
    try {
      const result = await outbox.deliver(turn, (response) => {
        const exchange = turn.user.metadata?.take_exchange;
        return { role: "bot", kind: "text", body: replyBody(response, thread.messages),
          metadata: { ...typedProjectTurnMetadata({ ...scope, role: "reply" }), ...response.row_metadata,
            ...(response.suggested_actions ? { suggested_actions: response.suggested_actions } : {}),
            ...(offersNextTake(response) ? { suggested_action: "record_again" } : {}),
            ...(exchange === undefined ? {} : { take_exchange: exchange }) } };
      });
      if (result && outbox.isCurrent()) await refreshAfterReply(result.reply);
      return Boolean(result);
    } catch {
      if (outbox.isPending(turn)) {
        if (!turn.user.metadata?.will_voice) setDraft((current) => current || turn.draft);
        setTypingQuestion(turn.question?.client_id ?? null);
      }
    }
  }

  async function answerText(retry?: PendingChatTurn, spoken?: SpokenChatAnswer, captured = turnTarget(retry),
    actionText?: string): Promise<boolean> {
    if (isBoundTremble(spoken, messages)) {
      return Boolean(await sendBoundTremble(spoken, messages, rememberOpening, {
        userId, thinking: sending, sending: sendingRef.current, ready: outbox.ready,
      }, (held) => { sendingRef.current = held; setSending(held); }, async () => {
        if (spoken) await keepChatReplyAudio(spoken, userId);
      }, () => outbox.isCurrent(), () => { setDraft(""); pinBottom(); }));
    }
    const answer = retry?.request.question ?? spoken?.text ?? actionText ?? draft.trim();
    if (!answer || sending || sendingRef.current || !outbox.ready) return false;
    const { focus, question, take, clipReference } = captured;
    const existing = retry ?? (spoken ? undefined
      : outbox.turns.findLast((t) => samePending(t, answer, take, question, focus, clipReference)));
    if (existing && outbox.isSending(existing)) return false;
    sendingRef.current = true;
    setSending(true);
    try {
      const hasAudio = spoken ? await keepChatReplyAudio(spoken, userId) : false;
      if (!outbox.isCurrent()) return false;
      if (!retry) {
        if (!actionText && !spoken) setDraft("");
      } else if (!spoken) setDraft((current) => current === retry.draft ? "" : current);
      setTypingQuestion(null);
      pinBottom();
      await deliverTypedTurn(existing ?? beginTypedTurn(answer, captured, spoken, hasAudio));
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
    return true;
  }

  const saveMomentTry: SaveMomentTry = async (moment, attempt) => {
    if (!userId || !outbox.ready || !outbox.isCurrent() || sendingRef.current ||
        moment.reference.arc_id !== activeProject.arcId) return false;
    const pending = outbox.turns.find(turn => turn.user.client_id === attempt.id);
    if (pending) return Boolean(await deliverTypedTurn(pending));
    const spoken = await hearMomentTry(moment, attempt, userId, outbox.isCurrent);
    if (!spoken || !outbox.isCurrent()) return false;
    const target = turnTarget(undefined, undefined, moment.reference);
    return Boolean(await deliverTypedTurn(beginTypedTurn(spoken.text, target, spoken, true)));
  };

  function refreshAfterReply(reply: LoungeMessage) {
    if (offersIdealText(reply)) {
      setAskTarget((current) => current === askTarget ? null : current);
      const take = idealOfferTake(reply, recordingTakes);
      if (take && (!isTakeExchangeMessage(reply) || !reviewedTakeIds.has(take.sessionId))) {
        leaveAfterSave(documentExit.current, () => setOpenedIdealReply(reply.client_id));
      }
    }
    return thread.reload();
  }

  function resumeLiveFeedback(live: boolean) {
    if (live && takeReview?.replay) setTakeReview({ ...takeReview, replay: false, live: true });
  }

  function finishReview() {
    const closed = takeReview?.take.sessionId;
    setTakeReview(null);
    setAskTarget(null);
    refreshRuns();
    void thread.reload();
    if (closed) window.requestAnimationFrame(() => {
      const entry = Array.from(scrollRef.current?.querySelectorAll<HTMLElement>("[data-project-take]") ?? [])
        .find((item) => item.dataset.projectTake === closed);
      const preview = entry?.querySelector<HTMLButtonElement>("[data-take-review-message]");
      scrollWithinProject(preview);
      preview?.focus({ preventScroll: true });
    });
  }

  function openReview(target: TakeReviewTarget) {
    leavingReview(() => {
      setAskTarget(null);
      setTakeReview(target);
    });
  }

  function clearReplyContext() {
    setAskTarget(null);
    clipReply.dismiss();
    composerRef.current?.focus({ preventScroll: true });
  }

  function selectReplyContext(target: TakeReviewTarget) {
    clipReply.select();
    setAskTarget(target);
    composerRef.current?.focus({ preventScroll: true });
  }

  function jumpToMoment(moment: ChatPracticeMoment) {
    const { arc_id, take_session_id } = moment.reference;
    if (arc_id !== activeProject.arcId || !recordingTakes.some((take) => take.sessionId === take_session_id)) return;
    unpin();
    setReviewedMoment({ ...moment });
  }

  async function finishPractice() {
    const accepted = await answerText(undefined, undefined, {
      focus: undefined, question: null, take: undefined, review: null, target: null, clipReference: undefined,
    }, chipLabel("finish_practice", locale));
    if (accepted) {
      setAskTarget(null);
      setReviewedMoment(null);
      clipReply.dismiss();
    }
  }

  function selectStandaloneReply(message: LoungeMessage, snippet: string, quote: string) {
    const reference = coachMomentFromMetadata(message.metadata?.coach_moment);
    if (reference && reference.arc_id !== activeProject.arcId) return;
    const sessionId = reference?.take_session_id ?? takeSessionOf(message);
    const take = recordingTakes.find((item) => item.sessionId === sessionId);
    if (take) selectReplyContext({ take, focus: { step: "feedback", snippet_id: snippet }, quote });
  }

  function reviewLink(message: LoungeMessage) {
    const meta = message.metadata;
    if (message.role === "user" && meta?.will_voice === true && meta.take_exchange === false &&
      meta.clip_reference_explicit === true) return null;
    const destination = message.role === "bot" ? message.metadata?.review_destination as Partial<ReviewFocus> | undefined : undefined;
    const offeredStep = REVIEW_STEPS.find(({ step }) => step === destination?.step);
    const coords = offeredStep ? destination : message.metadata?.review_focus as Partial<ReviewFocus> | null;
    if (!coords || !["feedback", "practise", "ideal"].includes(coords.step ?? "")) return null;
    const take = recordingTakes.find((part) => part.sessionId === message.metadata?.take_session_id);
    if (!take) return null;
    const label = typeof coords.slide_index === "number" ? ` · Slide ${coords.slide_index + 1}` : "";
    const title = offeredStep?.label ?? "Take " + take.takeIndex + label + " · Back to review";
    return <button type="button" className={chatActionClass} onClick={() => openReview({
      take, focus: coords as ReviewFocus, openedFromAt: message.client_created_at,
    })}>{title}</button>;
  }

  function recordNext(file?: File) {
    if (recordingActive) return;
    leavingReview(() => {
      keepNextTakeShare(null);
      clearPracticeResume(userId, activeProject.arcId);
      startRecording();
      onRecord(activeProject, file, ownChatId ?? undefined);
    });
  }

  function recordOffer(message: LoungeMessage) {
    return message.role === "bot" && offersNextTake(message.metadata)
      ? <RecordNextTakeLink offer={message.metadata} onRecord={() => recordNext()} /> : null;
  }

  function replyActions(message: LoungeMessage, inReview = false) {
    if (message.role !== "bot") return null;
    const setup = message.metadata?.speaking_setup as Record<string, unknown> | undefined;
    const summary = setup?.introduction === true
      ? <IntroductionOutcome setup={setup} completed={message.metadata?.introduction_completed} locale={locale} /> : null;
    if (setup && message.client_id !== latestSetupPrompt) return summary;
    const destination = inReview && message.metadata?.review_destination ? reviewLink(message) : null;
    const offer = recordOffer(message);
    const actions = setupVisibleActions(coerceSuggestedActions(message.metadata?.suggested_actions), message.metadata?.speaking_setup)
      .filter((action) => action === "record_short_clip"
        || action === "pick_talk_deadline" || action === "edit_talk_setup" || action === "continue_to_practice"
        || action === "calendar15_rehearsal");
    const send = (value: string) => void answerText(undefined, undefined, turnTarget(), value);
    const choices = message.metadata?.speaking_choices;
    if (!destination && !offer && !actions.length && !choices) return summary;
    return <>{summary}{destination}{offer}<SpeakingIntroChoices setup={latestSetup} options={choices}
      disabled={sending} onAnswer={send} />{actions.map((action) => {
      if (action === "pick_talk_deadline") return <SpeakingDeadlineAction key={action} setup={message.metadata?.speaking_setup}
        disabled={sending} onSave={send} />;
      return <button key={action} type="button" className={chatActionClass} disabled={sending}
        onClick={() => action === "record_short_clip" ? voice.startInvited()
          : send(chipLabel(action, locale))}>
        {chipLabel(action, locale)}
      </button>;
    })}</>;
  }


  function renderTake(take: TrainingTake) {
    const selected = takeReview?.take.sessionId === take.sessionId ? { ...takeReview, take } : null;
    const forTake = messages.filter((message) => message.metadata?.take_session_id === take.sessionId);
    const preview = takePreview(forTake);
    return <div key={take.sessionId} data-project-take={take.sessionId} className="flex flex-col gap-2">
      <ChatTakeRecording take={take}
        moment={reviewedMoment?.reference.take_session_id === take.sessionId ? reviewedMoment : null} />
      {automaticFeedbackRows(messages, take.sessionId).map(renderOrdinaryMessage)}
      {selected || readyForReview(take) ? <TakeConversation title={`Take ${take.takeIndex} · Feedback walk`}
        preview={preview} expanded={Boolean(selected)} showPreview={Boolean(selected?.replay)}
        onExpandedChange={(open) => {
          if (open) openReview({ take, replay: true, focus: { step: "feedback" } });
          else leavingReview(finishReview);
        }}>
        {selected ? <TakeReview key={take.sessionId} project={activeProject} target={selected}
        runs={runs[take.sessionId] ?? []} messages={forTake} recordingDock={recordingDock} exitRef={reviewExit} focusRef={reviewFocusRef}
        onAsk={selectReplyContext} onJumpToMoment={ownChatId ? jumpToMoment : undefined}
        hasInlineMoment={Boolean(ownChatId) && forTake.some((message) => offersInChatMoment(coachMomentFromMetadata(message.metadata?.coach_moment)))}
        onClose={() => leavingReview(finishReview)} rememberOpening={ownChatId ? undefined : rememberOpening}
        onPracticeEnded={() => { refreshRuns(); void thread.reload(); }}
        savedWordings={linkedWording} onWordingSaved={() => { void thread.reload(); }}
        renderFooter={(message) => {
          const retry = failedTurns.get(message.client_id);
          return retry ? <div data-project-chat-error>
            <ChatTurnRetry disabled={sending || outbox.readingHistory} onRetry={() => void answerText(retry)} />
          </div> : replyActions(message, !selected.live && message.metadata?.live_take_feedback !== true);
        }} /> : null}
      </TakeConversation> : null}
    </div>;
  }

  function renderMessage(message: LoungeMessage, ideal?: TrainingTake) {
    const link = ideal ? null : reviewLink(message);
    return (
      message.role === "system" && message.metadata?.coach_wording_saved === true ? (
        linkedWording.has(String(message.metadata.wording_reply_id)) ? null :
          <CoachWordingCard key={message.client_id} message={message} project={activeProject.arcId} recordingDock={recordingDock} />
      ) : message.client_id === activeQuestion?.client_id ? (
        <div key={message.client_id} data-project-message={message.client_id} className="contents">
          <WillQuestionBubble
            body={message.body}
            chips={chips}
            open={pendingAnswer === null}
            disabled={sending}
            onAnswer={answerChoice}
          />
        </div>
      ) : (
        <Fragment key={message.client_id}>
          {hasTakeReplyContent(message) ? (
            <TakeConversationMessage message={message} project={activeProject.arcId} recordingDock={recordingDock} standalone
              onRefer={(snippet, quote) => selectStandaloneReply(message, snippet, quote)}
              onJumpToMoment={ownChatId ? jumpToMoment : undefined}
              wordingSaved={linkedWording.has(message.client_id)} onWordingSaved={() => { void thread.reload(); }}>
              {link}
            </TakeConversationMessage>
          ) : (
            <div
              data-project-message={message.client_id}
              data-bubble=""
              data-row={message.role === "user" ? "me" : "app"}
              className={`max-w-[86%] empty:hidden ${message.role === "user" ? "ml-auto" : "mr-auto"} ${conversationBubbleClass(message.role === "user")}`}
            >
              {message.metadata?.human_coach_author === "Artur" && <p className="mb-1 text-[13px] font-medium text-muted-foreground">Artur · Speaking coach</p>}
              {message.role === "bot" ? withoutCoachTranscriptFooter(introductionCompletionBody(message, locale)) : message.body}
              {link}
            </div>
          )}
          {replyActions(message)}
          {failedTurns.has(message.client_id) && (
            <div data-project-chat-error>
              <ChatTurnRetry disabled={sending || outbox.readingHistory} onRetry={() => void answerText(failedTurns.get(message.client_id))} />
            </div>
          )}
        </Fragment>
      )
    );
  }

  function renderOrdinaryMessage(message: LoungeMessage) {
    const take = idealOfferTake(message, recordingTakes);
    const close = () => leaveAfterSave(documentExit.current, () => setOpenedIdealReply(null));
    return <div key={message.client_id} data-search-message={message.client_id} className="flex min-w-0 flex-col gap-2 empty:hidden">
      <div className={WILLAB_CONTENT_RAIL + " flex min-w-0 flex-col gap-2 empty:hidden"}>
        {renderMessage(message, take)}
      </div>
      {take ? <TakeConversation title="Ideal text" expanded={openedIdealReply === message.client_id}
        onExpandedChange={(open) => open
          ? leaveAfterSave(documentExit.current, () => setOpenedIdealReply(message.client_id))
          : close()}>
        <InlineTakeIdealText project={activeProject} take={take} exitRef={documentExit} onClose={close} />
      </TakeConversation> : null}
    </div>;
  }

  /** The same "+" as the Speaking coach chat (backend N700 item 1): a
   *  recording uploaded here is this project's next Take. */
  function composerFiles(): ComposerFileAction[] {
    const files: ComposerFileAction[] = [{
      label: "Upload a recording", accept: "audio/*", sendFile: (file) => {
        const error = validateAudioUpload(file);
        setUploadError(error);
        if (error) return false;
        recordNext(file);
        return true;
      },
    }];
    files.push({ label: recordNextTakeLabel(locale),
      open: () => recordNext() });
    if (slides.item) files.push({ label: slides.item.label, open: slides.item.onOpen });
    return files;
  }

  function composerStatus() {
    const error = uploadError || voice.error;
    return error ? <p role="alert" className="px-2 pb-1 text-sm">
      {error} {!uploadError && voice.retry ? <button type="button" onClick={() => void voice.retry?.()} className={chatActionClass}>Try again</button> : null}
    </p> : undefined;
  }

  function processingStatus() {
    if (pendingRecording && !recordingTakes.some((take) =>
      take.uploadKey === pendingRecording.key || take.sessionId === pendingRecording.sessionId)) {
      return <PendingRecordingBubbles take={pendingRecording} onOpen={() => onOpenPendingRecording?.(pendingRecording)} />;
    }
    return <ProjectProcessingStatus active={recordingActive} failed={failed} marker={processingMarker}
      retrying={retrying} onRetry={() => void retryProcessing()} />;
  }

  function renderComposer() {
    return (
      <div className="peer-[:not(:empty)]:hidden">
      <div className={WILLAB_CONTENT_RAIL + " mb-1 flex flex-wrap items-center justify-end gap-x-3 px-2 empty:hidden"} data-project-practice-actions>
        {askTarget && !cue ? <ProjectReviewContext target={askTarget} onClear={clearReplyContext} /> : null}
        {canFinishPractice && !sending && !voice.recording && !voice.sending && !recordingActive ? (
          <button type="button" className={chatActionClass} onClick={() => void finishPractice()}>
            {chipLabel("finish_practice", locale)}
          </button>
        ) : null}
      </div>
      <ChatComposer personal phoneChat key={activeProject.arcId} className={WILLAB_CONTENT_RAIL}
        inputRef={composerRef}
        above={askTarget || cue ? undefined : <ClipReplyContext messages={messages} enabled={!clipReply.cleared}
          hidePracticeOffer={Boolean(ownChatId)} onClear={clearReplyContext} />}
        formAttrs={{ "data-project-question-composer": "" }}
        placeholder={cue ? undefined : uiText(locale, activeQuestion ? "typeYourAnswer" : "messageAboutProject")}
        inputLabel="Answer about this take" sendLabel="Send answer" value={draft}
        onValue={setDraft} onSend={() => answerText()}
        autoFocus={!cue && (typingAnswer || Boolean(askTarget) || pendingTyped?.phase === "send_failed")}
        busy={sending || voice.sending}
        files={composerFiles()}
        mic={cue && voice.mic ? { ...voice.mic, showLabel: true } : takeInvitationMic(voice.mic, ownChatId &&
          takeMicIsReady(messages, recordingTakes.at(-1)?.createdAt) ? recordNext : undefined, locale, recordingActive)}
        recording={voice.recording} status={composerStatus()} />
      </div>
    );
  }

  return (
    <ChatPracticeContext.Provider value={chatPractice}>
    <ChatTakeReadoutProvider key={JSON.stringify([userId, activeProject.arcId])}>
    <IPhoneMomentHost scope={JSON.stringify([userId, activeProject.arcId])} held={[recordingActive, voice.recording, voice.sending, sending].some(Boolean)}
      onSave={saveMomentTry}>
    <div data-project-chat className="flex min-h-0 min-w-0 flex-1 flex-col bg-background">
      <ProjectChatHeader project={activeProject} onBack={workspace ? undefined : back} />

      <ChatScroll ref={scrollRef} data-project-scroll className="px-4 py-4">
        <div className="flex min-h-full w-full flex-col justify-end gap-2">
          {projectTimeline(recordingTakes, ordinaryMessages, messages).map((entry) =>
            entry.kind === "take" ? renderTake(entry.take) : renderOrdinaryMessage(entry.message)
          )}
          <div className={`${WILLAB_CONTENT_RAIL} flex min-w-0 flex-col gap-2 empty:hidden`}>
          <PendingProjectAnswer pending={pendingAnswer} visibleMessages={visibleMessages} />
          <ProjectChatTurnError pendingTap={pendingTap} />
          {processingStatus()}
          {outbox.processingVoice || voice.sending && !sending
            ? <ChatRecordingStatus transcribing={!outbox.processingVoice} />
            : sending ? <TypingDots label="Will is replying" /> : null}
          </div>
        </div>
      </ChatScroll>

      <div ref={setRecordingDock} data-project-walk-capture className={WILLAB_CONTENT_RAIL + " peer empty:hidden"} />
      {renderComposer()}
      {slides.layer}
    </div>
    </IPhoneMomentHost>
    </ChatTakeReadoutProvider>
    </ChatPracticeContext.Provider>
  );
}
