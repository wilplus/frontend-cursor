"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Quote } from "lucide-react";
import type { LoungeMessage } from "@/services/api/loungeMessages";
import { chatArtifactContent } from "@/lib/willab/chatArtifact";
import { WILLAB_CONTENT_RAIL } from "@/lib/willab/layout";
import { coachMomentFromMetadata } from "@/services/api/coachMoment";
import { coachWording } from "@/services/api/coachWording";
import { humanCoachOffer } from "@/services/api/humanCoach";
import { chatVoiceFocus, chatVoicePath, fetchChatVoice } from "@/services/api/willQuestion";
import { readChatReplyAudio } from "@/lib/willab/voiceNoteOutbox";
import { withoutCoachTranscriptFooter } from "../willabHelpers";
import CoachMoment from "../CoachMoment";
import { offersInChatMoment } from "../loungePrompts";
import CoachWordingCard from "../CoachWordingCard";
import CoachVideo from "../CoachVideo";
import Linkified from "../Linkified";
import LoungeAiVoiceBubble, { aiVoiceOfMeta } from "../LoungeAiVoiceBubble";
import { RichText } from "../RichText";
import { isSavedPracticeAttempt, PastAttempt } from "../TakeReviewPracticeHistory";
import WalkPlayer from "../walk/WalkPlayer";
import { useUserId } from "../useUserId";
import { noteMomentReached, shownInChat } from "@/lib/willab/momentReached";
import { ArtifactText, artifactDocument } from "./ReplyArtifact";
import { ConversationBubble, ConversationDocument } from "./TakeConversation";
import HumanCoachHandoff from "./HumanCoachHandoff";
import { chatPractice, ChatPracticeReply } from "./ChatPractice";

export default function TakeConversationMessage({
  message, project, recordingDock, footer, replayOnly, onRefer, onJumpToMoment, standalone = false, wordingSaved = false, onWordingSaved, children,
}: {
  message: LoungeMessage;
  project?: string;
  recordingDock?: HTMLDivElement | null;
  footer?: ReactNode;
  replayOnly?: boolean;
  onRefer?: (snippet: string, words: string) => void;
  onJumpToMoment?: Parameters<typeof CoachMoment>[0]["onJumpToMoment"];
  /** This reply is outside a Take recap and owns its own practice playback. */
  standalone?: boolean;
  wordingSaved?: boolean;
  onWordingSaved?: () => void;
  children?: ReactNode;
}) {
  const inline = Boolean(onJumpToMoment);
  const playback = useMemo(() => replyPlayback(message, project, inline), [message, project, inline]);
  const { own, clip, audio, video, ai, text, artifact, document, reference, snippet, handoff, wording, focusedAudio,
    canRefer, legacyAi } = playback;
  useMomentReached({ own, reference, clip, video });
  const marker = { "data-project-message": project ? message.client_id : undefined,
    "data-automatic-take-feedback": message.metadata?.automatic_take_feedback as string | undefined };
  if (isSavedPracticeAttempt(message)) return <div {...marker} className={WILLAB_CONTENT_RAIL}><PastAttempt row={message} /></div>;
  if (legacyAi) return <div {...marker} className={WILLAB_CONTENT_RAIL}>
    <LoungeAiVoiceBubble body={text} practiceId={legacyAi.practiceId} then={legacyAi.then} fallback={legacyAi.fallback}
      seed={message.client_id} avatar={null} />
  </div>;
  const voice = isSpokenReply(message);
  const showBubble = [text.trim(), audio, voice, focusedAudio, video, ai, reference, artifact?.moment,
    artifact?.intervention, artifact?.output, handoff, wording, children].some(Boolean);
  if (!showBubble && !document && !footer) return null;
  const example = takeMessageExample(message.client_id, video, ai);
  const refer = captionCanRefer(canRefer, inline, reference, message) ? onRefer : undefined;
  return <>
    <div {...marker} className="contents">
      {showBubble ? <ConversationBubble speaker={own}>
        <TakeMessageCaption text={text} snippet={snippet} onRefer={refer} linkify={standalone} />
        {voice ? <SpokenReply message={message} /> : null}
        {audio ? <WalkPlayer look="bare" seed={message.client_id} src={audio} label="Recording"
          startOffsetMs={typeof clip?.start_ms === "number" ? clip.start_ms : null}
          durationMs={typeof clip?.duration_ms === "number" ? clip.duration_ms : null} /> : null}
        {focusedAudio ? <ChatVoicePlayer key={focusedAudio} turn={focusedAudio} stored label="Recording" /> : null}
        <ReplyPractice message={message} replayOnly={replayOnly} reference={reference} example={example} artifact={artifact}
          project={project} recordingDock={recordingDock} includeHistory={standalone} onJumpToMoment={onJumpToMoment} />
        {wording ? <CoachWordingCard message={message} project={project} recordingDock={recordingDock}
          savedReply={wordingSaved} onSaved={onWordingSaved} /> : null}
        {handoff ? <HumanCoachHandoff offer={handoff} insideProject={Boolean(project)} /> : null}
        {children}
      </ConversationBubble> : null}
      {document ? <ConversationDocument title={document.title}><ArtifactText text={document.text} /></ConversationDocument> : null}
    </div>
    {footer ? <div data-take-message-actions={message.client_id} className={WILLAB_CONTENT_RAIL}>{footer}</div> : null}
  </>;
}

function replyPlayback(message: LoungeMessage, project: string | undefined, inline: boolean) {
  const parts = takeMessageParts(message);
  const { reference, ai, audio, video, artifact } = parts;
  if (!inline) return { ...parts, legacyAi: message.kind === "walk_step" && !audio && !video && !reference && !artifact ? ai : null };
  // A stored voice id does not identify recorded words. Generate an example
  // through the exact citation and keep historical unscoped ids out of playback.
  const exact = ai && reference && reference.arc_id === project && reference.playback !== false && !reference.intervention
    ? { ...reference, practise: true, intervention: "ai_audio" as const } : reference;
  return { ...parts, reference: exact, ai: null, audio: exact ? null : audio, legacyAi: null };
}

function captionCanRefer(allowed: boolean, inChat: boolean, reference: ReturnType<typeof coachMomentFromMetadata>,
  message: LoungeMessage,
) {
  const aiPractice = reference?.playback === true && chatPractice(message)?.tool === "ai_audio";
  return allowed && !(inChat && (reference?.playback === true || offersInChatMoment(reference) || aiPractice));
}

function ReplyPractice({ message, ...moment }: { message: LoungeMessage } & Parameters<typeof CoachMoment>[0]) {
  const { reference, project } = moment;
  const practice = chatPractice(message);
  if (practice && reference && (!project || reference.arc_id === project)) {
    return <ChatPracticeReply plan={practice} reference={reference} replyId={message.client_id}
      project={project} onJumpToMoment={moment.onJumpToMoment} replayOnly={moment.replayOnly} />;
  }
  return <CoachMoment {...moment} feedback={message.body} />;
}

function takeMessageExample(id: string, video: string | null, ai: ReturnType<typeof aiVoiceOfMeta>) {
  if (!video && !ai) return null;
  return <>
    {video ? <CoachVideo compact src={video} /> : null}
    {ai ? <LoungeAiVoiceBubble inline body="" practiceId={ai.practiceId} then={ai.then} fallback={ai.fallback}
      seed={id} avatar={null} /> : null}
  </>;
}

/** The coach's queue hears every moment the chat shows (backend N691 item 1). */
function useMomentReached({ own, reference, clip, video }: {
  own: boolean;
  reference: ReturnType<typeof coachMomentFromMetadata>;
  clip: Record<string, unknown> | null;
  video: string | null;
}): void {
  const cited = reference?.snippet_id ?? (typeof clip?.snippet_id === "string" ? clip.snippet_id : null);
  const reached = own ? null : cited;
  const exercise = Boolean(reference?.practise || reference?.intervention);
  useEffect(() => {
    noteMomentReached(reached, shownInChat({ exercise, coachVideo: Boolean(video) }));
  }, [reached, exercise, video]);
}

function takeMessageSource(message: LoungeMessage, wording: ReturnType<typeof coachWording>) {
  const meta = message.metadata ?? {};
  const own = message.role === "user";
  const clip = meta.clip && typeof meta.clip === "object" ? meta.clip as Record<string, unknown> : null;
  const voiceFocus = message.role === "bot" ? chatVoiceFocus(meta.chat_voice_focus) : null;
  const source = message.role === "bot" ? coachMomentFromMetadata(meta.coach_moment) : null;
  const reference = source && source.playback === undefined && (wording || voiceFocus || chatPractice(message))
    ? { ...source, playback: false } : source;
  const playClip = own || (reference?.playback ?? !(wording || voiceFocus));
  const audio = playClip && typeof clip?.src === "string" ? clip.src : null;
  const focusedAudio = voiceFocus?.playback === true ? voiceFocus.turn_id : null;
  return { clip, reference, audio, voiceFocus, focusedAudio };
}

function takeMessageParts(message: LoungeMessage) {
  const meta = message.metadata ?? {};
  const own = message.role === "user";
  const video = typeof meta.video === "string" ? meta.video : null;
  const ai = message.role === "bot" ? aiVoiceOfMeta(meta) : null;
  const oldOffer = meta.human_coach_handoff as { book?: unknown } | undefined;
  const text = own ? message.body : oldOffer?.book === true ? "" : withoutCoachTranscriptFooter(message.body);
  const content = own ? null : chatArtifactContent(meta.chat_artifact);
  const document = content && artifactDocument(content.output) ? { title: content.title, text: content.output } : null;
  const artifact = document && content ? { ...content, output: undefined } : content;
  const wording = message.role === "bot" ? coachWording(meta.coach_wording) : null;
  const source = takeMessageSource(message, wording);
  const canRefer = !source.voiceFocus;
  const snippet = [source.reference?.snippet_id, meta.snippet_id, source.clip?.snippet_id]
    .find((id): id is string => typeof id === "string");
  const handoff = message.role === "bot" ? humanCoachOffer(meta.human_coach_handoff) : null;
  return { own, video, ai, text, artifact, document, snippet, handoff, wording, canRefer, ...source };
}

function isSpokenReply(message: LoungeMessage) {
  return message.role === "user" && (message.metadata?.voice_clip === true || message.metadata?.will_voice === true);
}

export function hasTakeReplyContent(message: LoungeMessage, allowUnscopedWording = true): boolean {
  if (message.role === "user") return isSpokenReply(message);
  if (message.role !== "bot") return false;
  const { artifact, reference, audio, video, ai, handoff, wording, focusedAudio } = takeMessageParts(message);
  return Boolean(artifact || reference || audio || focusedAudio || video || ai || handoff ||
    (wording && (allowUnscopedWording || wording.take_session_id)));
}

function SpokenReply({ message }: { message: LoungeMessage }) {
  return <div className="mt-2 empty:hidden" data-chat-voice>
    <ChatVoicePlayer key={message.client_id} turn={message.client_id} stored={message.metadata?.voice_clip === true}
      label="Your recording"
      durationMs={typeof message.metadata?.duration_ms === "number" ? message.metadata.duration_ms : null} />
  </div>;
}

function ChatVoicePlayer({ turn, stored, label, durationMs }: {
  turn: string; stored: boolean; label: string; durationMs?: number | null;
}) {
  const user = useUserId();
  const [checkedOwner, setCheckedOwner] = useState<string | null>(null);
  const [local, setLocal] = useState<{ owner: string; src: string; saved: boolean } | null>(null);
  const [failedOwner, setFailedOwner] = useState<string | null>(null);
  const fetchSaved = Boolean(stored && user && failedOwner === user);
  useEffect(() => {
    if (!user || typeof URL.createObjectURL !== "function") return;
    const controller = new AbortController();
    let src: string | null = null;
    const load = fetchSaved ? fetchChatVoice(turn, controller.signal) : readChatReplyAudio(turn, user);
    void load.then((audio) => {
      if (controller.signal.aborted || !audio) return;
      src = URL.createObjectURL(audio);
      setLocal({ owner: user, src, saved: fetchSaved });
    }).catch(() => undefined).finally(() => {
      if (!controller.signal.aborted) setCheckedOwner(user);
    });
    return () => {
      controller.abort();
      if (src) URL.revokeObjectURL(src);
    };
  }, [fetchSaved, turn, user]);
  const localSrc = user && local?.owner === user && local.saved === fetchSaved ? local.src : null;
  const checkedLocal = Boolean(user) && (checkedOwner === user || typeof URL.createObjectURL !== "function");
  const src = localSrc ?? (stored && checkedLocal ? chatVoicePath(turn) : null);
  if (!src && !stored) return null;
  const retrySaved = stored && !fetchSaved && user ? () => setFailedOwner(user) : undefined;
  return <WalkPlayer key={user} look="bare" seed={turn} src={src} label={label} durationMs={durationMs}
    onError={retrySaved} onPlayError={retrySaved} />;
}

function TakeMessageCaption({ text, snippet, onRefer, linkify }: {
  text: string;
  snippet?: string;
  onRefer?: (snippet: string, words: string) => void;
  linkify: boolean;
}) {
  if (!text.trim()) return null;
  if (!snippet || !onRefer) return <p className="whitespace-pre-wrap">{linkify ? <Linkified text={text} /> : <RichText text={text} />}</p>;
  return <button type="button" onClick={() => onRefer(snippet, text)}
    title="Refer to this moment" className="flex min-h-11 items-start gap-2 whitespace-pre-wrap text-left hover:underline">
    <Quote className="mt-1 size-3.5 shrink-0 text-muted-foreground" aria-hidden />
    <span><RichText text={text} /></span>
  </button>;
}
