"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useUiLocale } from "@/components/ui/UiLocaleProvider";
import { SectionLoadingState } from "@/components/willab/LoadingState";
import { ConfirmDelete } from "@/components/willab/ProjectRowMenu";
import { fetchTrainings, type TrainingArc } from "@/services/api/trainings";
import { unarchiveProject } from "@/services/api/projectArchive";
import { refreshProjectTrainings } from "@/lib/willab/projectTrainings";
import { archiveOwnChat, isRetiredSection, listOwnChats, setOwnChatDeletionRequested, type OwnChat } from "@/services/api/ownChats";
import { changeChatStructure, fetchChatStructure, type ChatStructure } from "@/services/api/chatStructure";
import {
  cancelProjectDeletion,
  requestProjectDeletion,
} from "@/services/api/projectDeletion";
import {
  PROJECT_DELETE_ENABLED,
  PROJECT_DELETION_COPY,
} from "@/lib/willab/projectDeletionCopy";
import { PROJECT_ARCHIVE_COPY } from "@/lib/willab/projectArchiveCopy";
import { fetchTrainingConsent } from "@/services/api/trainingConsent";
import {
  LEAVING_COPY,
  PROJECT_DELETION_WINDOW_ENABLED,
  deletionDate,
  withTrainingLine,
} from "@/lib/legal/leavingCopy";

/* -------------------------------------------------------------------------- */
/*  Archive and deletion controls in the chat sidebar.                        */
/*                                                                            */
/*  One button opens the list of the person's projects, archived ones         */
/*  included. An archived project says so and can be unarchived. Deleting a   */
/*  project happens here, never on the project picker: Delete asks first with */
/*  the signed words (N8) and sends nothing until "Request deletion"; a       */
/*  pending request can be cancelled; a confirmed one cannot. Delete stays    */
/*  off (PROJECT_DELETE_ENABLED) until a deletion can finish.                 */
/*                                                                            */
/*  For a person with an active training yes the confirm ends with the        */
/*  signed "A model already trained stays." (W5 A, N50; it retired N10's      */
/*  sentence, TC-7b). Since N48.4 Q17 A the backend says whether a request    */
/*  can still be cancelled; the 7-day window's words are signed (W4 A) and go */
/*  on with Delete itself (PROJECT_DELETION_WINDOW_ENABLED, leavingCopy.ts).  */
/* -------------------------------------------------------------------------- */

const ARCHIVE = PROJECT_ARCHIVE_COPY;
const DELETION = PROJECT_DELETION_COPY;
const CHAT_DELETION = {
  en: {
    title: (name: string) => `Delete "${name}"?`,
    body: "This sends a request to delete this chat and its attachments. You can cancel the request while it’s pending.",
    request: "Request deletion",
    pending: "Deletion requested",
    cancel: "Cancel deletion",
  },
  pl: {
    title: (name: string) => `Usunąć „${name}”?`,
    body: "Wyślesz prośbę o usunięcie tego czatu i jego załączników. Możesz ją anulować, dopóki oczekuje na realizację.",
    request: "Poproś o usunięcie",
    pending: "Wysłano prośbę o usunięcie",
    cancel: "Anuluj prośbę",
  },
} as const;

/** The settings prototype's outline buttons (.ob/.obs) hover grey, not the
 *  outline variant's orange, and keep their text colour (D-CS-6). */
export const QUIET_HOVER = "hover:bg-muted hover:text-foreground";

/** The confirm's body: N8's, or with the window on its first sentence and
 *  the window's words; an active training yes adds W5's line at the end. */
export function projectConfirmBody(
  trainingYes: boolean,
  windowEnabled: boolean = PROJECT_DELETION_WINDOW_ENABLED,
): string {
  const body = windowEnabled
    ? `${DELETION.bodyFirstSentence} ${LEAVING_COPY.projectWindow}`
    : DELETION.body;
  return withTrainingLine(body, trainingYes);
}

/** A pending row's label: the day it completes once the window's words are
 *  signed and the day is still ahead, "Deletion pending" otherwise. */
export function pendingLabel(
  dueAt: string | null,
  windowEnabled: boolean = PROJECT_DELETION_WINDOW_ENABLED,
): string {
  const date = windowEnabled ? deletionDate(dueAt) : null;
  return date ? LEAVING_COPY.projectDeletedOn(date) : DELETION.pending;
}

export type ChatDataSelection = "archived" | { chatId: string; arcId: string | null };

function archiveTitle(locale: string) {
  return locale === "pl" ? "Zarchiwizowane czaty" : "Archived chats";
}

export function ArchivedChatsCard() {
  const locale = useUiLocale();
  const [open, setOpen] = useState(false);
  return <section id="projects" className="mt-6 scroll-mt-20 rounded-2xl border border-border p-5">
    {open ? <ProjectsCard selection="archived" onChanged={() => void refreshProjectTrainings()} /> : (
      <Button type="button" variant="outline" className={`rounded-full ${QUIET_HOVER}`} onClick={() => setOpen(true)}>
        {archiveTitle(locale)}
      </Button>
    )}
  </section>;
}

export default function ProjectsCard({ selection, onChanged }: { selection: ChatDataSelection; onChanged?: () => void }) {
  const locale = useUiLocale();
  const chatCopy = CHAT_DELETION[locale];
  const archiveView = selection === "archived";
  const heading = archiveView ? archiveTitle(locale)
    : (locale === "pl" ? "Dane czatu" : "Chat data");
  const [projects, setProjects] = useState<TrainingArc[] | null>(null);
  const [chats, setChats] = useState<OwnChat[]>([]);
  const [legacy, setLegacy] = useState<ChatStructure | null>(null);
  const [failed, setFailed] = useState(false);
  const [confirmingChat, setConfirmingChat] = useState<OwnChat | null>(null);
  const [confirming, setConfirming] = useState<TrainingArc | null>(null);
  const [rowFailed, setRowFailed] = useState<string | null>(null);
  // An active training yes, read with the list. Unknown reads as no: the
  // body without W5's line, which is what everyone saw before training.
  const [trainingYes, setTrainingYes] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    const [list, training, ownChats, oldChats] = await Promise.all([
      fetchTrainings({ includeArchived: true }),
      PROJECT_DELETE_ENABLED ? fetchTrainingConsent() : Promise.resolve(null),
      listOwnChats({ includeRetired: archiveView }).catch(() => null),
      fetchChatStructure().catch(() => null),
    ]);
    setTrainingYes(training?.active === true);
    setChats(ownChats ?? []);
    setLegacy(oldChats);
    if (list === null) {
      setFailed(true);
      return;
    }
    setProjects(list.filter((p) => p.topic.trim().length > 0));
  }, [archiveView]);
  useEffect(() => { void load(); }, [load]);

  function update(arcId: string, change: Partial<TrainingArc>) {
    setProjects((list) =>
      (list ?? []).map((p) => (p.arcId === arcId ? { ...p, ...change } : p)),
    );
  }

  async function run(arcId: string, action: () => Promise<boolean>) {
    setRowFailed(null);
    const ok = await action().catch(() => false);
    if (!ok) setRowFailed(arcId);
    else onChanged?.();
  }

  async function requestDelete(project: TrainingArc): Promise<boolean> {
    const result = await requestProjectDeletion(project.arcId);
    if (result.ok) {
      update(project.arcId, {
        deletion: result.deletion ?? {
          state: "pending",
          dueAt: null,
          cancellable: true,
        },
      });
      setConfirming(null);
      onChanged?.();
    }
    return result.ok;
  }

  async function requestChatDelete(chat: OwnChat, requested: boolean): Promise<boolean> {
    if (requested && !chat.archived) {
      const archived = await archiveOwnChat(chat.id, true);
      if (!archived?.archived) return false;
      setChats((list) => list.map((item) => item.id === chat.id ? archived : item));
    }
    const updated = await setOwnChatDeletionRequested(chat.id, requested);
    if (!updated || updated.deletionRequested !== requested) return false;
    setChats((list) => list.map((item) => item.id === chat.id ? updated : item));
    if (requested) setConfirmingChat(null);
    if (requested) onChanged?.();
    return true;
  }

  async function restoreChat(chat: OwnChat): Promise<boolean> {
    if (chat.section === "speaking" && legacy?.coach === "archived" && !await restoreLegacy("coach")) return false;
    const restored = await archiveOwnChat(chat.id, false);
    if (!restored || restored.archived) return false;
    setChats((list) => list.map((item) => item.id === chat.id ? restored : item));
    return true;
  }

  async function restoreProject(project: TrainingArc, archivedChat?: OwnChat): Promise<boolean> {
    if (archivedChat && !await restoreChat(archivedChat)) return false;
    if (!project.archived) return true;
    const ok = await unarchiveProject(project.arcId);
    if (ok) update(project.arcId, { archived: false });
    return ok;
  }

  async function restoreLegacy(section: "coach" | "builder"): Promise<boolean> {
    const restored = await changeChatStructure({ action: "restore", section });
    if (restored?.[section] !== "active") return false;
    setLegacy(restored);
    return true;
  }

  const listedChats = chats.filter((chat) => !chat.arcId && (archiveView
    ? chat.archived || isRetiredSection(chat) || chat.section === "speaking" && legacy?.coach === "archived" : chat.id === selection.chatId));
  const archivedByProject = new Map(chats.filter((chat) => chat.archived && chat.arcId).map((chat) => [chat.arcId, chat]));
  const listedProjects = projects?.filter((project) => archiveView
    ? project.archived || Boolean(project.deletion) || archivedByProject.has(project.arcId) : project.arcId === selection.arcId) ?? [];
  const legacyRows = archiveView ? [
    legacy?.coach === "archived" && !listedChats.some((chat) => chat.section === "speaking") ? { id: "coach" as const, title: "New chat" } : null,
    legacy?.builder === "archived" && legacy.published_chat ? { id: "builder" as const, title: legacy.published_chat.name } : null,
  ].filter((item) => item !== null) : [];

  return (
    <section className="px-2 py-3" aria-label={heading}>
      <h2 className="text-base font-semibold">{heading}</h2>
      {failed ? (
        <p role="alert" className="mt-3 text-sm text-muted-foreground">
          {locale === "pl" ? "Nie udało się wczytać czatów." : "Couldn’t load your chats."}{" "}
          <button
            type="button"
            onClick={() => void load()}
            className="underline underline-offset-2"
          >
            Try again
          </button>
        </p>
      ) : projects === null ? (
        // Still loading: the voice mark, never a blank card that reads
        // as "no projects" (founder 2026-10-07: "your projects is
        // empty, and I do have projects!").
        <SectionLoadingState />
      ) : listedProjects.length === 0 ? (listedChats.length || legacyRows.length ? null : (
        <p className="mt-3 text-sm text-muted-foreground">{archiveView
          ? (locale === "pl" ? "Brak zarchiwizowanych czatów." : "No archived chats.")
          : (locale === "pl" ? "Nie znaleziono czatu." : "Chat unavailable.")}</p>
      )) : (
        <ul className="mt-3 divide-y divide-border">
          {listedProjects.map((project) => {
            const archivedChat = archivedByProject.get(project.arcId);
            const archived = project.archived || Boolean(archivedChat);
            return (
            <li
              key={project.arcId}
              className="flex flex-wrap items-center justify-between gap-2 py-3"
            >
              <span className="min-w-0 break-words text-[15px]">
                {project.topic}
                {archived ? (
                  <span className="ml-2 text-[13px] text-muted-foreground">
                    {ARCHIVE.archived}
                  </span>
                ) : null}
                {project.deletion ? (
                  <span className="ml-2 text-[13px] text-muted-foreground">
                    {pendingLabel(project.deletion.dueAt)}
                  </span>
                ) : null}
              </span>
              <span className="flex items-center gap-2">
                {archived && !project.deletion ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className={`rounded-full ${QUIET_HOVER}`}
                    onClick={() =>
                      void run(project.arcId, () => restoreProject(project, archivedChat))
                    }
                  >
                    {ARCHIVE.unarchive}
                  </Button>
                ) : null}
                {PROJECT_DELETE_ENABLED &&
                project.deletion?.cancellable ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="rounded-full"
                    onClick={() =>
                      void run(project.arcId, async () => {
                        const result = await cancelProjectDeletion(
                          project.arcId,
                        );
                        if (result.ok) update(project.arcId, { deletion: null });
                        return result.ok;
                      })
                    }
                  >
                    {DELETION.cancel}
                  </Button>
                ) : null}
                {PROJECT_DELETE_ENABLED && !project.deletion ? (
                  <Button
                    type="button"
                    size="sm"
                    className="rounded-full bg-record text-record-foreground hover:bg-record/90"
                    onClick={() => setConfirming(project)}
                  >
                    Delete
                  </Button>
                ) : null}
              </span>
              {rowFailed === project.arcId ? (
                <p role="alert" className="w-full text-[12px] text-record">
                  Couldn&apos;t save that. Try again.
                </p>
              ) : null}
            </li>
            );
          })}
        </ul>
      )}
      {listedChats.length || legacyRows.length ? (
        <ul className="mt-3 divide-y divide-border">
          {listedChats.map((chat) => (
            <ArchivedConversation key={chat.id} title={archiveChatTitle(chat)} failed={rowFailed === chat.id}
              archived={archiveView || chat.archived}
              onRestore={isRetiredSection(chat) || chat.deletionRequested || !(archiveView || chat.archived) ? undefined : () => void run(chat.id, () => restoreChat(chat))}
              action={chat.deletionRequested === undefined ? undefined : chat.deletionRequested
                ? { label: chatCopy.cancel, onClick: () => void run(chat.id, () => requestChatDelete(chat, false)) }
                : { label: chatCopy.request, onClick: () => setConfirmingChat(chat) }}
              status={chat.deletionRequested ? chatCopy.pending : undefined} />
          ))}
          {legacyRows.map(({ id, title }) => (
            <ArchivedConversation key={id} title={title} failed={rowFailed === id}
              onRestore={() => void run(id, () => restoreLegacy(id))} />
          ))}
        </ul>
      ) : null}
      {confirmingChat ? (
        <ConfirmDelete
          copy={{ title: chatCopy.title(archiveChatTitle(confirmingChat)), body: chatCopy.body, confirmLabel: chatCopy.request }}
          onCancel={() => setConfirmingChat(null)}
          onDelete={() => requestChatDelete(confirmingChat, true)}
        />
      ) : null}
      {confirming ? (
        <ConfirmDelete
          copy={{
            title: DELETION.title(confirming.topic),
            body: projectConfirmBody(trainingYes),
            confirmLabel: DELETION.confirm,
          }}
          onCancel={() => setConfirming(null)}
          onDelete={() => requestDelete(confirming)}
        />
      ) : null}
    </section>
  );
}

function archiveChatTitle(chat: OwnChat): string {
  return !chat.title && isRetiredSection(chat) ? "Principles" : chat.title;
}

function ArchivedConversation({ title, failed, onRestore, action, status, archived = true }: {
  title: string;
  failed: boolean;
  onRestore?: () => void;
  action?: { label: string; onClick: () => void };
  status?: string;
  archived?: boolean;
}) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 py-3">
      <span className="min-w-0 break-words text-[15px]">
        {title}{archived ? <span className="ml-2 text-[13px] text-muted-foreground">{ARCHIVE.archived}</span> : null}
        {status ? <span className="ml-2 text-[13px] text-muted-foreground">{status}</span> : null}
      </span>
      <span className="flex flex-wrap items-center gap-2">
        {onRestore ? <Button type="button" variant="outline" size="sm" className={`rounded-full ${QUIET_HOVER}`} onClick={onRestore}>
          {ARCHIVE.unarchive}
        </Button> : null}
        {action ? <Button type="button" variant="outline" size="sm"
          className={`rounded-full ${status ? QUIET_HOVER : "text-record hover:bg-record/10 hover:text-record"}`} onClick={action.onClick}>
          {action.label}
        </Button> : null}
      </span>
      {failed ? <p role="alert" className="w-full text-[12px] text-record">Couldn&apos;t save that. Try again.</p> : null}
    </li>
  );
}
