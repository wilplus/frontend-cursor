"use client";

import IPhoneInlineButton from "@/components/willab/chats/IPhoneInlineButton";
import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from "react";
import { ArrowUp, File, Image as ImageIcon, LoaderCircle, Mic, Paperclip, Square, Trash2, X } from "lucide-react";
import { useIPhoneComposer } from "./useIPhoneComposer";
import { useWorkspaceSidebar } from "./ChatWorkspace";
import { pickIPhoneChatFile } from "@/lib/phone/chatSurface";
import { cn } from "@/lib/utils";
import { useUiLocale } from "@/components/ui/UiLocaleProvider";
import { coerceTargetSeconds, formatRecordingClock } from "../willabHelpers";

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
  attrs?: Partial<Record<`data-${string}`, string>>;
};

export type ComposerRecording = {
  elapsedMs: number;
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
    message: "Message", send: "Send", files: "Add files", fileRetry: "Couldn’t open that file. Choose it again.", remove: "Remove attachment",
    start: "Start recording", stop: "Stop", recording: "Recording",
    listening: "Listening…", transcribing: "Transcribing your recording…",
    answer: "Record your answer", ready: "Recording ready", queued: "For next message",
    discard: "Discard recording", trash: "Throw it away", failed: "Could not send. Try again.",
  },
  pl: {
    message: "Wiadomość", send: "Wyślij", files: "Dodaj pliki", fileRetry: "Nie udało się otworzyć pliku. Wybierz go ponownie.", remove: "Usuń załącznik",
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
  const file = "sendFile" in action;
  const id = JSON.stringify([action.label, file ? action.scope ?? "" : null, file ? action.accept ?? "" : null]);
  const symbol = !file ? "ellipsis.circle" : action.accept?.startsWith("audio/") ? "waveform"
    : action.accept?.startsWith("image/") ? "photo" : "doc";
  return { id, title: action.label, symbol };
}

function nativeAttachmentOptions(actions: readonly ComposerFileAction[]) {
  // An unrestricted, photo or video input also offers Photos and Camera on iOS.
  // Give those choices their original WebKit tap so the full system menu opens.
  const documentsOnly = actions.every(action => !("sendFile" in action) || Boolean(action.accept &&
    action.accept.split(",").every(part => /^(?:audio\/[\w*.+-]+|application\/pdf|\.pdf)$/i.test(part.trim()))));
  return documentsOnly ? actions.map(attachmentOption) : [];
}

function stagedFileAction(staged: StagedFile | null, actions: readonly ComposerFileAction[]) {
  if (!staged) return null;
  return actions.find((action): action is PickAttachment =>
    "sendFile" in action && action.label === staged.choice.label && action.scope === staged.choice.scope);
}

/** The three slots stay mounted as a chat moves from writing to capturing. */
export default function ChatComposer({
  phoneChat = false,
  placeholder,
  inputLabel,
  inputRef,
  value,
  initialValue = "",
  onValue,
  onSend,
  sendLabel,
  autoFocus,
  maxLength,
  newlines,
  busy,
  textDisabled,
  voiceRequired,
  mic,
  recording,
  transcribing,
  voiceDraft,
  files = NO_FILES,
  above,
  idleCenter,
  status,
  className,
  formAttrs,
}: ChatComposerProps) {
  const copy = COMPOSER_COPY[useUiLocale()];
  const [localDraft, setLocalDraft] = useState(initialValue);
  const [stagedFile, setStagedFile] = useState<StagedFile | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [failed, setFailed] = useState(false);
  const submitted = useRef(false);
  const selectAttachment = useRef<((id: string) => void) | null>(null);
  const text = value ?? localDraft;
  const latestText = useRef(text);
  latestText.current = text;
  const field = useRef<HTMLTextAreaElement | null>(null);
  const updateText = onValue ?? setLocalDraft;
  const waiting = Boolean(submitting || transcribing);
  const inputHeld = Boolean(recording || transcribing);
  const canType = onSend !== undefined && !textDisabled && !voiceRequired && !inputHeld;
  const fileAction = stagedFileAction(stagedFile, files);
  const typed = canType ? text.trim() : "";
  const sendable = voiceRequired ? voiceDraft : voiceDraft ?? fileAction ?? typed;
  const ready = !inputHeld && Boolean(sendable);
  const canSubmit = ready && !busy && !submitting;

  const nativeForm = useIPhoneComposer({ enabled: phoneChat, fallback: [idleCenter, voiceDraft, stagedFile, voiceRequired, transcribing,
    mic?.attrs?.["data-take-mic"] !== undefined],
    text, canType, label: inputLabel, placeholder, sendLabel, copy, busy, submitting, maxLength, recording,
    fileOptions: () => nativeAttachmentOptions(files), selectFile: id => selectAttachment.current?.(id),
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
      if (voiceDraft) {
        if (await voiceDraft.send() === false) setFailed(true);
        return;
      }
      if (voiceRequired) return;
      if (fileAction && stagedFile) {
        if (await fileAction.sendFile(stagedFile.file) === false) {
          setFailed(true);
          return;
        }
        setStagedFile((current) => current === stagedFile ? null : current);
        return;
      }
      if (!typed || !onSend) return;
      if (await onSend(text) === false) {
        if (!nativeForm.current?.hasAttribute("data-native-present")) field.current?.focus();
        setFailed(true);
        return;
      }
      if (value === undefined && latestText.current === text) updateText("");
    } catch {
      setFailed(true);
    } finally {
      submitted.current = false;
      setSubmitting(false);
    }
  }

  return (
    <div data-chat-bar="" data-chat-phone={phoneChat ? "" : undefined} className={cn("min-w-0 shrink-0 px-2 pt-1 pb-[max(0.5rem,env(safe-area-inset-bottom))]", className)}>
      {above}
      <ComposerDrafts stagedFile={stagedFile} voiceDraft={recording ? undefined : voiceDraft}
        queued={Boolean(voiceRequired || recording || !fileAction)} locked={submitting}
        onRemoveFile={() => setStagedFile(null)} />
      <SendStatus status={status} failed={failed && ready} label={copy.failed} />
      <VoiceStatus recording={recording} transcribing={transcribing} copy={copy} />
      <form ref={nativeForm} {...formAttrs} data-chat-composer="" data-chat-box="" aria-busy={Boolean(busy || waiting)}
        className="flex min-h-[54px] min-w-0 items-center gap-px rounded-[28px] border border-border bg-background p-1 focus-within:border-muted-foreground"
        onSubmit={(event) => { event.preventDefault(); void send(); }}>
        <FilesSlot files={files} onPick={setStagedFile} disabled={submitting} selection={selectAttachment} />
        <VoiceActivity recording={recording} transcribing={transcribing} label={copy.transcribing} />
        <ComposerField center={idleCenter} inputRef={setField} hidden={inputHeld} disabled={!canType}
          value={voiceRequired ? "" : text} onValue={updateText} label={inputLabel ?? placeholder ?? copy.message}
          placeholder={composerPlaceholder(copy, voiceRequired, voiceDraft, placeholder)}
          maxLength={maxLength} newlines={newlines} send={send} />
        <SendSlot ready={ready} disabled={!canSubmit} label={sendLabel ?? copy.send} />
        <MicSlot mic={mic} recording={recording} required={voiceRequired} submitting={waiting} />
      </form>
    </div>
  );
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
      <LoaderCircle className="size-4 shrink-0 motion-safe:animate-spin" />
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

function FilesSlot({ files, onPick, disabled, selection }: {
  selection: Ref<(id: string) => void>;
  files: readonly ComposerFileAction[];
  onPick: (file: StagedFile) => void;
  disabled: boolean;
}) {
  const copy = COMPOSER_COPY[useUiLocale()];
  const [open, setOpen] = useState(false);
  const [fileRetry, setFileRetry] = useState(false);
  const scope = useWorkspaceSidebar()?.scope;
  const destination = useRef({ files, disabled, scope });
  destination.current = { files, disabled, scope };
  const picking = useRef(false);
  const slot = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const choice = useRef<PickAttachment | null>(null);
  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !slot.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  useImperativeHandle(selection, () => (id: string) => {
    const chosen = files.find(item => attachmentOption(item).id === id);
    if (disabled || !chosen) return;
    if ("open" in chosen) select(chosen);
    else void selectNativeFile(chosen);
  });

  async function selectNativeFile(action: PickAttachment) {
    if (picking.current) return;
    picking.current = true;
    const id = attachmentOption(action).id;
    let selected: File | null | undefined;
    let failed = false;
    try {
      selected = await pickIPhoneChatFile(action.accept);
    } catch {
      failed = true;
    } finally {
      picking.current = false;
    }
    const current = destination.current;
    if (!slot.current?.isConnected || slot.current.closest("[hidden], [inert]") || current.disabled || current.scope !== scope) return;
    const owner = current.files.find((item): item is PickAttachment => "sendFile" in item && attachmentOption(item).id === id);
    if (!owner) return;
    if (selected === undefined) {
      setFileRetry(failed);
      setOpen(true);
    } else if (selected) onPick({ file: selected, choice: owner });
  }

  function select(action: ComposerFileAction) {
    setFileRetry(false);
    setOpen(false);
    trigger.current?.focus();
    if ("open" in action) {
      action.open();
    } else if (picker.current) {
      choice.current = action;
      picker.current.accept = action.accept ?? "";
      picker.current.click();
    }
  }

  return (
    <div ref={slot} className="relative shrink-0" onKeyDown={(event) => {
      if (event.key === "Escape" && open) {
        event.stopPropagation();
        setOpen(false);
        trigger.current?.focus();
      }
    }}>
      <button ref={trigger} type="button" className={CONTROL} aria-label={copy.files} title={copy.files} data-chat-files=""
        aria-expanded={open} disabled={disabled || !files.length} onClick={() => setOpen((shown) => !shown)}>
        <Paperclip className="size-[18px]" aria-hidden />
      </button>
      {open ? (
        <div className="absolute bottom-full left-0 z-20 mb-2 grid min-w-44 rounded-xl border border-border bg-background p-1 text-sm text-foreground shadow-lg">
          {fileRetry && <p role="alert" className="px-2.5 py-1 text-sm text-destructive">{copy.fileRetry}</p>}
          {files.map((action) => (
            <IPhoneInlineButton key={action.label} type="button" appearance="menu" symbol={attachmentOption(action).symbol} onClick={() => select(action)}
              className="flex min-h-11 items-center gap-2 whitespace-nowrap rounded-lg px-2.5 text-left hover:bg-muted">
              {"icon" in action && action.icon ? action.icon
                : "accept" in action && action.accept?.startsWith("image/") ? <ImageIcon className="size-4" aria-hidden />
                : <File className="size-4" aria-hidden />}
              {action.label}
            </IPhoneInlineButton>
          ))}
        </div>
      ) : null}
      {files.some((action) => "sendFile" in action) ? <input ref={picker} type="file" hidden data-chat-file-pick="" onChange={(event) => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = "";
        if (file && choice.current) onPick({ file, choice: choice.current });
        choice.current = null;
      }} /> : null}
    </div>
  );
}

function MicSlot({ mic, recording, required, submitting }: {
  mic?: ComposerMic;
  recording?: ComposerRecording;
  required?: boolean;
  submitting: boolean;
}) {
  const copy = COMPOSER_COPY[useUiLocale()];
  const label = recording ? recording.stopLabel ?? copy.stop : mic?.label ?? copy.start;
  const disabled = recording ? !recording.stop : !mic || mic.disabled || submitting;
  const ready = !recording && mic?.ready && !disabled;
  return (
    <IPhoneInlineButton appearance={recording?.showStopLabel ? "tinted" : undefined} symbol="stop.fill" nativeTitle={label} {...(recording ? recording.attrs : mic?.attrs)} type="button" data-chat-mic="" aria-label={label} title={label}
      data-recording={recording ? "" : undefined} disabled={disabled}
      data-practice-ready={ready ? "" : undefined}
      onClick={recording ? recording.stop : mic?.start}
      className={cn(CONTROL, recording?.showStopLabel && "w-auto gap-2 whitespace-nowrap px-3 text-sm font-semibold", recording ? "bg-destructive/10 text-destructive hover:bg-destructive/15" :
        required && mic ? "bg-foreground text-background hover:bg-foreground/90 disabled:bg-muted" :
          ready ? "bg-primary text-primary-foreground hover:bg-primary/90" : undefined)}>
      {recording ? <Square className="size-4 fill-current" aria-hidden /> : <Mic className="size-5" aria-hidden />}
      {recording?.showStopLabel && recording.stop ? label : null}
    </IPhoneInlineButton>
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
        ) : <span className={cn("hidden flex-1 items-center justify-center gap-0.5 min-[340px]:flex",
          recording.listening && "motion-safe:animate-pulse")} aria-hidden>
          {[8, 14, 20, 12, 18, 10, 14].map((height, index) => (
            <span key={index} className="w-0.5 rounded-full bg-destructive" style={{ height }} />
          ))}
        </span>}
      </>}
      {recording.discard ? (
        <button type="button" className={cn(REMOVE, "ml-auto")} aria-label={copy.trash} onClick={recording.discard}>
          <Trash2 className="size-4" aria-hidden />
        </button>
      ) : null}
    </div>
  );
}
