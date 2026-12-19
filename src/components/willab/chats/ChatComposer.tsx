"use client";

import { useEffect, useLayoutEffect, useImperativeHandle, useMemo, useRef, useState, type ReactNode, type Ref } from "react";
import { createPortal } from "react-dom";
import { LoadingBubble } from "../LoadingState";
import { ArrowUp, File, Image as ImageIcon, LoaderCircle, Mic, Paperclip, Plus, Square, Trash2, X } from "lucide-react";
import { useChatCapabilities, pickIPhoneChatFile } from "@/lib/phone/chatSurface";
import { useWorkspaceSidebar } from "./ChatWorkspace";
import { uiText } from "@/lib/uiLocale";
import { useIPhoneComposer } from "./useIPhoneComposer";
import { cn } from "@/lib/utils";
import { useUiLocale } from "@/components/ui/UiLocaleProvider";
function coerceTargetSeconds(v: unknown): number | null {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : null;
}

function formatRecordingClock(elapsed: number, targetSec: unknown): { label: string; overrun: boolean } {
  const e = Math.max(0, elapsed);
  const target = coerceTargetSeconds(targetSec);
  const overrun = target != null && e > target;
  const magnitude = target == null ? Math.floor(e) : overrun ? Math.floor(e - target) : Math.ceil(target - e);
  const pad = (n: number) => n.toString().padStart(2, "0");
  const label = magnitude >= 3600
    ? `${Math.floor(magnitude / 3600)}:${pad(Math.floor((magnitude % 3600) / 60))}:${pad(magnitude % 60)}`
    : `${Math.floor(magnitude / 60)}:${pad(magnitude % 60)}`;
  return { label: `${overrun ? "-" : ""}${label}`, overrun };
}

type KeepDraft = void | boolean | Promise<void | boolean>;

type PickAttachment = {
  label: string;
  accept?: string;
  scope?: string;
  sendFile: (file: File) => KeepDraft;
};

export type ComposerFileAction = PickAttachment | {
  label: string;
  icon?: ReactNode;
  open: () => void;
};

export type ComposerMic = {
  start: () => void;
  label?: string;
  disabled?: boolean;
  ready?: boolean;
  showLabel?: boolean;
  attrs?: Partial<Record<`data-${string}`, string>>;
};

export type ComposerRecording = {
  elapsedMs: number;
  levels?: readonly number[];
  listening?: boolean;
  targetSeconds?: number | string | null;
  stop?: () => void;
  finishAndSend?: () => void;
  discard?: () => void;
  stopLabel?: string;
  showStopLabel?: boolean;
  center?: ReactNode;
  attrs?: Partial<Record<`data-${string}`, string>>;
};

export type ComposerVoiceDraft = {
  preview: ReactNode;
  send: () => KeepDraft;
  discard: () => void;
};

export type ChatComposerProps = {
  hideMic?: boolean;
  phoneChat?: boolean;
  placeholder?: string;
  inputLabel?: string;
  inputRef?: Ref<HTMLTextAreaElement>;
  value?: string;
  initialValue?: string;
  onValue?: (draft: string) => void;
  onSend?: (draft: string) => KeepDraft;
  sendLabel?: string;
  autoFocus?: boolean;
  maxLength?: number;
  newlines?: boolean;
  busy?: boolean;
  textDisabled?: boolean;
  voiceRequired?: boolean;
  mic?: ComposerMic;
  recording?: ComposerRecording;
  transcribing?: boolean;
  voiceDraft?: ComposerVoiceDraft;
  files?: readonly ComposerFileAction[];
  above?: ReactNode;
  idleCenter?: ReactNode;
  status?: ReactNode;
  className?: string;
  formAttrs?: Record<`data-${string}`, string>;
};

const COMPOSER_COPY = {
  en: {
    message: "Message", send: "Send", files: "Add files", remove: "Remove attachment",
    start: "Start recording", stop: "Stop", recording: "Recording",
    listening: "Listening…", transcribing: "Transcribing your recording…",
    answer: "Record your answer", ready: "Recording ready", queued: "For next message",
    discard: "Discard recording", trash: "Throw it away", failed: "Could not send. Try again.",
  },
  pl: {
    message: "Wiadomość", send: "Wyślij", files: "Dodaj pliki", remove: "Usuń załącznik",
    start: "Zacznij nagrywać", stop: "Zatrzymaj", recording: "Nagrywanie",
    listening: "Słucham…", transcribing: "Spisuję nagranie…",
    answer: "Nagraj odpowiedź", ready: "Nagranie gotowe", queued: "Do następnej wiadomości",
    discard: "Usuń nagranie", trash: "Odrzuć nagranie", failed: "Nie udało się wysłać. Spróbuj ponownie.",
  },
};
const CONTROL = "flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-default disabled:text-muted-foreground/50 disabled:hover:bg-transparent";
const REMOVE = "flex size-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-background focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring [@media(pointer:coarse)]:size-11";
const NO_FILES: readonly ComposerFileAction[] = [];

type StagedFile = { file: File; choice: PickAttachment };

function attachmentOption(action: ComposerFileAction) {
  const id = "sendFile" in action ? [action.label, action.scope, action.accept] : [action.label];
  return { id: JSON.stringify(id), title: action.label, symbol: "doc" };
}

function supportsDocumentMenu(actions: readonly ComposerFileAction[]) {
  // Photo, camera and unrestricted pickers retain all of WebKit's system sources.
  return actions.every(action => !("sendFile" in action) || Boolean(action.accept &&
    action.accept.split(",").every(part => /^(?:audio\/[\w*.+-]+|application\/pdf|\.pdf)$/i.test(part.trim()))));
}

function useIPhoneFileActions(enabled: boolean, files: readonly ComposerFileAction[], staged: StagedFile | null) {
  const capabilities = useChatCapabilities(enabled);
  const selection = useRef<((id: string) => void) | null>(null);
  return {
    selection,
    nativePicker: Boolean(capabilities.documentPicker),
    options: capabilities.anchoredMenus && capabilities.documentPicker && supportsDocumentMenu(files) ? files.map(attachmentOption) : [],
    needsWeb: Boolean(staged && !capabilities.stagedAttachments),
  };
}

function stagedFileAction(staged: StagedFile | null, actions: readonly ComposerFileAction[]) {
  if (!staged) return null;
  return actions.find((action): action is PickAttachment =>
    "sendFile" in action && action.label === staged.choice.label && action.scope === staged.choice.scope);
}

async function sendComposerDraft(state: {
  voiceDraft?: ComposerVoiceDraft;
  voiceRequired?: boolean;
  fileAction: PickAttachment | null | undefined;
  stagedFile: StagedFile | null;
  typed: string;
  onSend?: (text: string) => KeepDraft;
  text: string;
}): Promise<"ok" | "failed" | "file" | "text" | "skip"> {
  if (state.voiceDraft) return (await state.voiceDraft.send()) === false ? "failed" : "ok";
  if (state.voiceRequired) return "skip";
  if (state.fileAction && state.stagedFile) {
    return (await state.fileAction.sendFile(state.stagedFile.file)) === false ? "failed" : "file";
  }
  if (!state.typed || !state.onSend) return "skip";
  return (await state.onSend(state.text)) === false ? "failed" : "text";
}

function refocusAfterFailedSend(native: HTMLFormElement | null, field: HTMLTextAreaElement | null) {
  if (!native?.hasAttribute("data-native-present")) field?.focus();
}

function composerReady(state: {
  inputHeld: boolean; voiceRequired?: boolean; voiceDraft: unknown; fileAction: unknown; typed: string;
}) {
  if (state.inputHeld) return false;
  if (state.voiceRequired) return Boolean(state.voiceDraft);
  return Boolean(state.voiceDraft || state.fileAction || state.typed);
}

function composerCanSubmit(state: {
  inputHeld: boolean; voiceRequired?: boolean; voiceDraft: unknown; fileAction: unknown; typed: string; busy?: boolean; submitting: boolean;
}) {
  if (state.busy || state.submitting) return false;
  return composerReady(state);
}

/** The three slots stay mounted as a chat moves from writing to capturing. */
export default function ChatComposer(props: ChatComposerProps) {
  const {
    phoneChat, hideMic, placeholder, inputLabel, inputRef, value, onValue, onSend, sendLabel,
    autoFocus, maxLength, newlines, busy, textDisabled, voiceRequired, mic, recording,
    transcribing, voiceDraft, files, above, idleCenter, status, className, formAttrs,
  } = composerDefaults(props);
  const copy = COMPOSER_COPY[useUiLocale()];
  const [localDraft, setLocalDraft] = useState(props.initialValue ?? "");
  const [stagedFile, setStagedFile] = useState<StagedFile | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [failed, setFailed] = useState(false);
  const submitted = useRef(false);
  const attachments = useIPhoneFileActions(phoneChat, files, stagedFile);
  const text = value ?? localDraft;
  const latestText = useRef(text);
  latestText.current = text;
  const field = useRef<HTMLTextAreaElement | null>(null);
  const isRecording = Boolean(recording);
  function updateText(next: string) {
    (onValue ?? setLocalDraft)(next);
  }
  const inputHeld = Boolean(recording || transcribing);
  const canType = onSend !== undefined && !textDisabled && !voiceRequired && !inputHeld;
  const fileAction = stagedFileAction(stagedFile, files);
  const typed = canType ? text.trim() : "";
  const waiting = Boolean(submitting || transcribing);
  const ready = composerReady({ inputHeld, voiceRequired, voiceDraft, fileAction, typed });
  const canSubmit = composerCanSubmit({ inputHeld, voiceRequired, voiceDraft, fileAction, typed, busy, submitting });

  const nativeForm = useIPhoneComposer({ enabled: phoneChat, fallback: [hideMic, idleCenter, voiceDraft, attachments.needsWeb, voiceRequired, transcribing,
    mic?.attrs?.["data-take-mic"] !== undefined],
    text, canType, label: inputLabel, placeholder, sendLabel, copy, busy, submitting, maxLength, recording,
    fileOptions: attachments.options,
    stagedFile: Boolean(fileAction), selectFile: id => attachments.selection.current?.(id),
    setText: updateText, submit: send });

  function setField(node: HTMLTextAreaElement | null) {
    field.current = node;
    if (typeof inputRef === "function") inputRef(node);
    else if (inputRef) inputRef.current = node;
  }

  useEffect(() => {
    const el = field.current;
    if (!el || inputHeld) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [inputHeld, text]);

  useEffect(() => {
    if (autoFocus && canType) field.current?.focus();
  }, [autoFocus, canType]);

  async function send() {
    if (!canSubmit || submitted.current) return;
    submitted.current = true;
    setSubmitting(true);
    setFailed(false);
    try {
      const sent = await sendComposerDraft({
        voiceDraft, voiceRequired, fileAction, stagedFile, typed, onSend, text,
      });
      if (sent === "failed") {
        refocusAfterFailedSend(nativeForm.current, field.current);
        setFailed(true);
        return;
      }
      if (sent === "file") setStagedFile((current) => current === stagedFile ? null : current);
      if (sent === "text" && value === undefined && latestText.current === text) updateText("");
    } catch {
      setFailed(true);
    } finally {
      submitted.current = false;
      setSubmitting(false);
    }
  }

  return (
    <ComposerBar
      phoneChat={phoneChat} className={className} above={above} stagedFile={stagedFile}
      voiceDraft={voiceDraft} recording={recording} voiceRequired={voiceRequired} fileAction={fileAction}
      submitting={submitting} onRemoveFile={() => setStagedFile(null)} status={status}
      failed={failed && ready} copy={copy} transcribing={transcribing} nativeForm={nativeForm}
      formAttrs={formAttrs} busy={busy} waiting={waiting} send={send} attachments={attachments}
      files={files} onPick={file => { setStagedFile(file); }} idleCenter={idleCenter}
      setField={setField} inputHeld={inputHeld} canType={canType} text={text} updateText={updateText}
      inputLabel={inputLabel} placeholder={placeholder} maxLength={maxLength} newlines={newlines}
      ready={ready} canSubmit={canSubmit} sendLabel={sendLabel} hideMic={hideMic} mic={mic}
    />
  );
}

function composerDefaults(props: ChatComposerProps) {
  return {
    ...props,
    phoneChat: props.phoneChat ?? false,
    hideMic: props.hideMic ?? false,
    files: props.files ?? NO_FILES,
  };
}

function ComposerBar(props: {
  phoneChat: boolean;
  className?: string;
  above?: ReactNode;
  stagedFile: StagedFile | null;
  voiceDraft?: ComposerVoiceDraft;
  recording?: ComposerRecording;
  voiceRequired?: boolean;
  fileAction: PickAttachment | null | undefined;
  submitting: boolean;
  onRemoveFile: () => void;
  status?: ReactNode;
  failed: boolean;
  copy: typeof COMPOSER_COPY.en;
  transcribing?: boolean;
  nativeForm: Ref<HTMLFormElement>;
  formAttrs?: ChatComposerProps["formAttrs"];
  busy?: boolean;
  waiting: boolean;
  send: () => Promise<void>;
  attachments: { nativePicker: boolean; selection: Ref<(id: string) => void> };
  files: readonly ComposerFileAction[];
  onPick: (file: StagedFile) => void;
  idleCenter?: ReactNode;
  setField: (node: HTMLTextAreaElement | null) => void;
  inputHeld: boolean;
  canType: boolean;
  text: string;
  updateText: (next: string) => void;
  inputLabel?: string;
  placeholder?: string;
  maxLength?: number;
  newlines?: boolean;
  ready: boolean;
  canSubmit: boolean;
  sendLabel?: string;
  hideMic: boolean;
  mic?: ComposerMic;
}) {
  return (
    <div data-chat-bar="" data-chat-phone={props.phoneChat ? "" : undefined} className={cn("min-w-0 shrink-0 px-2 pt-1 pb-[max(0.5rem,env(safe-area-inset-bottom))]", props.className)}>
      {props.above}
      <ComposerDrafts stagedFile={props.stagedFile} voiceDraft={props.recording ? undefined : props.voiceDraft}
        queued={draftsQueued(props.voiceRequired, props.recording, props.fileAction)} locked={props.submitting}
        onRemoveFile={props.onRemoveFile} />
      <SendStatus status={props.status} failed={props.failed} label={props.copy.failed} />
      <VoiceStatus recording={props.recording} transcribing={props.transcribing} copy={props.copy} />
      <form ref={props.nativeForm} {...props.formAttrs} data-chat-composer="" data-chat-box="" aria-busy={composerBusy(props.busy, props.waiting)}
        className="flex min-h-[54px] min-w-0 items-center gap-px rounded-[28px] border border-border bg-background p-1 focus-within:border-muted-foreground"
        onSubmit={(event) => { event.preventDefault(); void props.send(); }}>
        <FilesSlot nativePicker={props.attachments.nativePicker} selection={props.attachments.selection} files={props.files} onPick={props.onPick} disabled={props.submitting} />
        <VoiceActivity recording={props.recording} transcribing={props.transcribing} label={props.copy.transcribing} />
        <ComposerField center={props.idleCenter} inputRef={props.setField} hidden={props.inputHeld} disabled={!props.canType}
          value={fieldValue(props.voiceRequired, props.text)} onValue={props.updateText}
          label={composerFieldLabel(props.inputLabel, props.placeholder, props.copy.message)}
          placeholder={composerPlaceholder(props.copy, props.voiceRequired, props.voiceDraft, props.placeholder)}
          maxLength={props.maxLength} newlines={props.newlines} send={props.send} />
        <SendSlot ready={props.ready} disabled={!props.canSubmit} label={props.sendLabel ?? props.copy.send} />
        <MicSlot hidden={props.hideMic} mic={props.mic} recording={props.recording} required={props.voiceRequired} submitting={props.waiting} />
      </form>
    </div>
  );
}

function draftsQueued(voiceRequired: boolean | undefined, recording: ComposerRecording | undefined, fileAction: PickAttachment | null | undefined) {
  return Boolean(voiceRequired || recording || !fileAction);
}

function composerBusy(busy: boolean | undefined, waiting: boolean) {
  return Boolean(busy || waiting);
}

function fieldValue(voiceRequired: boolean | undefined, text: string) {
  return voiceRequired ? "" : text;
}

function VoiceStatus({ recording, transcribing, copy }: {
  recording?: ComposerRecording;
  transcribing?: boolean;
  copy: typeof COMPOSER_COPY.en;
}) {
  const message = recording?.listening ? copy.listening : transcribing ? copy.transcribing : "";
  return <span aria-live="polite" aria-atomic="true" className="sr-only">{message}</span>;
}

function VoiceActivity({ recording, transcribing, label }: {
  recording?: ComposerRecording;
  transcribing?: boolean;
  label: string;
}) {
  if (recording) return <RecordingCenter recording={recording} />;
  if (!transcribing) return null;
  return (
    <span aria-hidden="true" className="flex min-w-0 flex-1 items-center gap-2 px-1 text-sm text-muted-foreground">
      <span className="chat-wait-spinner"><LoaderCircle className="size-4 shrink-0 motion-safe:animate-spin" /></span>
      <span className="chat-wait-logo"><LoadingBubble size={20} /></span>
      {label}
    </span>
  );
}

function SendSlot({ ready, disabled, label }: { ready: boolean; disabled: boolean; label: string }) {
  if (!ready) return null;
  return (
    <button type="submit" data-chat-send="" aria-label={label} disabled={disabled}
      className={cn(CONTROL, "bg-foreground text-background hover:bg-foreground/90 disabled:bg-muted")}>
      <ArrowUp className="size-5" aria-hidden />
    </button>
  );
}

function SendStatus({ status, failed, label }: { status?: ReactNode; failed: boolean; label: string }) {
  return status ?? (failed ? <p role="alert" className="px-2 pb-1 text-sm text-destructive">{label}</p> : null);
}

function composerFieldLabel(inputLabel: string | undefined, placeholder: string | undefined, fallback: string) {
  return inputLabel ?? placeholder ?? fallback;
}

function composerPlaceholder(copy: typeof COMPOSER_COPY.en, voiceRequired?: boolean, voiceDraft?: ComposerVoiceDraft, placeholder?: string) {
  if (voiceRequired) return voiceDraft ? copy.ready : copy.answer;
  return placeholder ?? copy.message;
}

function ComposerField({ center, inputRef, value, onValue, label, placeholder, hidden, disabled, maxLength, newlines, send }: {
  center?: ReactNode;
  inputRef: Ref<HTMLTextAreaElement>;
  value: string;
  onValue: (draft: string) => void;
  label: string;
  placeholder: string;
  hidden: boolean;
  disabled: boolean;
  maxLength?: number;
  newlines?: boolean;
  send: () => Promise<void>;
}) {
  if (center && !hidden) return center;
  return (
    <textarea ref={inputRef} data-chat-input="" rows={1} hidden={hidden} disabled={disabled}
      aria-label={label} placeholder={placeholder} maxLength={maxLength}
      value={value} onChange={(event) => onValue(event.target.value)}
      enterKeyHint={newlines ? "enter" : "send"} autoComplete="off" autoCorrect="on" autoCapitalize="sentences" spellCheck
      className="scrollbar-none max-h-40 min-h-[42px] min-w-0 flex-1 resize-none overflow-x-hidden bg-transparent px-1 py-2.5 text-base leading-5 text-foreground outline-none placeholder:text-muted-foreground disabled:text-muted-foreground"
      onKeyDown={(event) => {
        if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing && !newlines) {
          event.preventDefault();
          void send();
        }
      }}
    />
  );
}

function ComposerDrafts({ stagedFile, voiceDraft, queued, locked, onRemoveFile }: {
  stagedFile: StagedFile | null;
  voiceDraft?: ComposerVoiceDraft;
  queued: boolean;
  locked: boolean;
  onRemoveFile: () => void;
}) {
  const copy = COMPOSER_COPY[useUiLocale()];
  if (!stagedFile && !voiceDraft) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5 px-1 pb-1.5 text-sm">
      {stagedFile ? (
        <span className="inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-xl bg-muted pl-2">
          <File className="size-4 shrink-0" aria-hidden />
          <span className="truncate">{stagedFile.file.name}</span>
          {queued ? <span className="text-muted-foreground">{copy.queued}</span> : null}
          <button type="button" className={REMOVE} aria-label={copy.remove} disabled={locked} onClick={onRemoveFile}>
            <X className="size-4" aria-hidden />
          </button>
        </span>
      ) : null}
      {voiceDraft ? (
        <span className="inline-flex max-w-full items-center gap-1 rounded-xl bg-muted">
          {voiceDraft.preview}
          <button type="button" className={REMOVE} aria-label={copy.discard} disabled={locked} onClick={voiceDraft.discard}>
            <Trash2 className="size-4" aria-hidden />
          </button>
        </span>
      ) : null}
    </div>
  );
}

function FilesSlot({ files, onPick, disabled, selection, nativePicker }: {
  nativePicker: boolean;
  selection: Ref<(id: string) => void>;
  files: readonly ComposerFileAction[];
  onPick: (file: StagedFile) => void;
  disabled: boolean;
}) {
  const locale = useUiLocale();
  const copy = COMPOSER_COPY[locale];
  const [open, setOpen] = useState(false);
  const [fileError, setFileError] = useState(false);
  const slot = useRef<HTMLDivElement>(null);
  const sidebar = useWorkspaceSidebar();
  const scope = sidebar?.scope;
  const phone = sidebar?.iphone === true;
  const menu = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ left: 0, bottom: 0 });
  useLayoutEffect(() => {
    if (!phone || !open) return;
    const place = () => {
      const rect = slot.current?.getBoundingClientRect();
      if (rect) setPosition({ left: Math.max(8, rect.left), bottom: window.innerHeight - rect.top + 6 });
    };
    place();
    const viewport = window.visualViewport;
    const chat = slot.current?.closest("[data-iphone-chat]");
    const layout = new ResizeObserver(place);
    const visibility = new MutationObserver(() => {
      if (slot.current?.closest("[hidden], [inert]")) setOpen(false);
    });
    if (chat) {
      layout.observe(chat);
      visibility.observe(chat, { subtree: true, attributes: true, attributeFilter: ["hidden", "inert"] });
    }
    window.addEventListener("resize", place);
    viewport?.addEventListener("resize", place);
    return () => {
      layout.disconnect();
      visibility.disconnect();
      window.removeEventListener("resize", place);
      viewport?.removeEventListener("resize", place);
    };
  }, [phone, open]);
  useEffect(() => { setOpen(false); }, [scope]);
  // A return to a previous chat must not revive an outstanding picker.
  const owner = useMemo(() => ({ scope }), [scope]);
  const current = useRef({ owner, files, disabled });
  current.current = { owner, files, disabled };
  const picking = useRef(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const choice = useRef<PickAttachment | null>(null);
  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !slot.current?.contains(event.target) && !menu.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  useImperativeHandle(selection, () => id => {
    const action = files.find(item => attachmentOption(item).id === id);
    if (disabled || !action || picking.current) return;
    if ("open" in action) action.open();
    else void chooseDocument(action, id);
  });

  async function chooseDocument(action: PickAttachment, id: string) {
    picking.current = true;
    let picked: File | null | undefined;
    try {
      picked = await pickIPhoneChatFile(action.accept ?? "");
    } catch {
      // A real tap in the web picker can recover from a failed bridge read.
    } finally {
      picking.current = false;
    }
    const here = current.current;
    if (!slot.current?.isConnected || slot.current.closest("[hidden], [inert]") || here.owner !== owner || here.disabled) return;
    const choice = here.files.find((item): item is PickAttachment => "sendFile" in item && attachmentOption(item).id === id);
    if (!choice) return;
    if (picked) onPick({ file: picked, choice });
    else if (picked === undefined) { setFileError(true); setOpen(true); }
  }

  function select(action: ComposerFileAction) {
    setFileError(false);
    setOpen(false);
    if (!phone) trigger.current?.focus();
    if ("open" in action) {
      action.open();
    } else if (phone && nativePicker && !fileError && supportsDocumentMenu([action])) {
      void chooseDocument(action, attachmentOption(action).id);
    } else if (picker.current) {
      choice.current = action;
      picker.current.accept = action.accept ?? "";
      picker.current.click();
    }
  }

  const popup = open && (
    <div ref={menu} data-chat-files-menu="" style={phone ? position : undefined}
      className={cn(phone ? "fixed z-[58]" : "absolute bottom-full left-0 z-20 mb-2",
        "grid min-w-44 max-w-[calc(100vw-16px)] rounded-xl border border-border bg-background p-1 text-sm text-foreground shadow-lg")}
      onPointerDown={event => { if (phone && event.pointerType === "mouse") event.preventDefault(); }}>
      {fileError && <p role="alert" className="px-2.5 py-1">{uiText(locale, "tryAgain")}</p>}
      {files.map((action) => (
        <button key={action.label} type="button" onClick={() => select(action)}
          className="flex min-h-11 items-center gap-2 whitespace-nowrap rounded-lg px-2.5 text-left hover:bg-muted">
          {"icon" in action && action.icon ? action.icon
            : "accept" in action && action.accept?.startsWith("image/") ? <ImageIcon className="size-4" aria-hidden />
            : <File className="size-4" aria-hidden />}
          {action.label}
        </button>
      ))}
    </div>
  );

  return (
    <div ref={slot} className="relative shrink-0" onKeyDown={(event) => {
      if (event.key === "Escape" && open) {
        event.stopPropagation();
        setOpen(false);
        if (!phone) trigger.current?.focus();
      }
    }}>
      <button ref={trigger} type="button" className={CONTROL} aria-label={copy.files} title={copy.files} data-chat-files=""
        aria-expanded={open} disabled={disabled || !files.length} onMouseDown={event => { if (phone) event.preventDefault(); }} onClick={() => setOpen((shown) => !shown)}>
        {phone ? <Plus className="size-6" aria-hidden /> : <Paperclip className="size-[18px]" aria-hidden />}
      </button>
      {popup && (phone ? createPortal(popup, document.body) : popup)}
      {files.some((action) => "sendFile" in action) ? <input ref={picker} type="file" hidden data-chat-file-pick="" onChange={(event) => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = "";
        if (file && choice.current) onPick({ file, choice: choice.current });
        choice.current = null;
      }} /> : null}
    </div>
  );
}

function micShowsLabel(showLabel: boolean | undefined, recording: ComposerRecording | undefined) {
  if (!showLabel) return false;
  return !recording || Boolean(recording.stop);
}

function micLabel(recording: ComposerRecording | undefined, mic: ComposerMic | undefined, copy: { stop: string; start: string }) {
  if (recording) return recording.stopLabel ?? copy.stop;
  return mic?.label ?? copy.start;
}

function micDisabled(recording: ComposerRecording | undefined, mic: ComposerMic | undefined, submitting: boolean) {
  if (recording) return !recording.stop;
  return !mic || Boolean(mic.disabled) || submitting;
}

function micClass(recording: ComposerRecording | undefined, mic: ComposerMic | undefined, required: boolean | undefined, ready: boolean, showLabel: boolean | undefined) {
  return cn(CONTROL, showLabel && "w-auto gap-2 whitespace-nowrap px-3 text-sm font-semibold",
    recording ? "bg-destructive/10 text-destructive hover:bg-destructive/15" :
      required && mic ? "bg-foreground text-background hover:bg-foreground/90 disabled:bg-muted" :
        ready ? "bg-primary text-primary-foreground hover:bg-primary/90" : undefined);
}

function MicSlot({ hidden, mic, recording, required, submitting }: {
  hidden: boolean;
  mic?: ComposerMic;
  recording?: ComposerRecording;
  required?: boolean;
  submitting: boolean;
}) {
  const copy = COMPOSER_COPY[useUiLocale()];
  if (hidden && !recording) return null;
  const label = micLabel(recording, mic, copy);
  const disabled = micDisabled(recording, mic, submitting);
  const ready = Boolean(!recording && mic?.ready && !disabled);
  const showLabel = micShowStop(recording, mic);
  return (
    <button {...micAttrs(recording, mic)} type="button" data-chat-mic="" aria-label={label} title={label}
      data-recording={recording ? "" : undefined} disabled={disabled}
      data-practice-ready={ready ? "" : undefined}
      onClick={recording ? recording.stop : mic?.start}
      className={micClass(recording, mic, required, ready, showLabel)}>
      {recording ? <Square className="size-4 fill-current" aria-hidden /> : <Mic className="size-5" aria-hidden />}
      {micShowsLabel(showLabel, recording) ? label : null}
    </button>
  );
}

function micAttrs(recording: ComposerRecording | undefined, mic: ComposerMic | undefined) {
  return recording ? recording.attrs : mic?.attrs;
}

function micShowStop(recording: ComposerRecording | undefined, mic: ComposerMic | undefined) {
  return recording ? recording.showStopLabel : mic?.showLabel;
}

function RecordingLevels({ recording }: { recording: ComposerRecording }) {
  return (
    <span className={cn("hidden flex-1 items-center justify-center gap-0.5 min-[340px]:flex",
      recording.listening && "motion-safe:animate-pulse")} aria-hidden>
      {recording.levels?.length ? recording.levels.map((level, index) => (
        <span key={index} className="w-0.5 rounded-full bg-destructive" style={{ height: 2 + level * 18 }} />
      )) : <span className="size-2 rounded-full bg-destructive" />}
    </span>
  );
}

function RecordingCenter({ recording }: { recording: ComposerRecording }) {
  const copy = COMPOSER_COPY[useUiLocale()];
  const seconds = recording.elapsedMs / 1000;
  const target = coerceTargetSeconds(recording.targetSeconds ?? null);
  const elapsed = formatRecordingClock(seconds, target);
  return (
    <div data-chat-capture="" className="flex min-w-0 flex-1 items-center gap-1 pl-1 text-sm sm:gap-2">
      {recording.center ?? <>
        <span className="truncate" aria-hidden={recording.listening || undefined}>
          {recording.listening ? copy.listening : copy.recording}
        </span>
        <span className={cn("shrink-0 tabular-nums", elapsed.overrun && "text-destructive")}>{elapsed.label}</span>
        {target ? (
          <span className="hidden h-1 flex-1 overflow-hidden rounded-full bg-border min-[340px]:block" aria-hidden>
            <span className={cn("block h-full rounded-full", elapsed.overrun ? "bg-destructive" : "bg-primary")}
              style={{ width: `${Math.min(100, seconds / target * 100)}%` }} />
          </span>
        ) : <RecordingLevels recording={recording} />}
      </>}
      {recording.discard ? (
        <button type="button" className={cn(REMOVE, "ml-auto")} aria-label={copy.trash} onClick={recording.discard}>
          <Trash2 className="size-4" aria-hidden />
        </button>
      ) : null}
    </div>
  );
}
