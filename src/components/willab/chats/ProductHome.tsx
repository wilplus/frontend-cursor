"use client";

import { useEffect, useRef, useState, type Dispatch, type ReactNode, type RefObject, type SetStateAction } from "react";
import { Archive, Database, Pencil, Plus } from "lucide-react";
import ProjectsCard, { type ChatDataSelection } from "@/components/account/ProjectsCard";
import { useUiLocale } from "@/components/ui/UiLocaleProvider";
import { uiText, uiTextWith, type UiLocale } from "@/lib/uiLocale";
import type { TrainingArc } from "@/services/api/trainings";
import { archiveProject } from "@/services/api/projectArchive";
import { renameProject } from "@/services/api/projectRename";
import { takeTrainings } from "@/services/api/bootPrefetch";
import { useUserId } from "../useUserId";
import { protectedDrafts } from "./OwnChatDraft";
import { VoiceMark } from "../LoadingState";
import { PdfPage } from "../pdfSlides";
import { LetterCircle } from "./ChatList";
import { OwnAvatar } from "./hostsetup/ChatIconPicker";
import ProjectRowMenu, { type RowMenuAction } from "../ProjectRowMenu";
import type { ChangeStructure, ChatStructure } from "@/services/api/chatStructure";
import type { Chat } from "@/services/api/chats";
import { refreshProjectTrainings, subscribeToProjectTrainings } from "@/lib/willab/projectTrainings";
import { LOUNGE_THREAD_MERGED_EVENT, OWN_CHAT_TITLED_EVENT } from "@/lib/funnel/loungeLocalThread";
import { COACH_PANEL_COPY } from "@/lib/willab/coachPanelCopy";
import type { PendingProjectTake } from "../usePendingProjectTakes";
import { archiveOwnChat, createOwnChat, listOwnChats, renameOwnChat, type OwnChat } from "@/services/api/ownChats";
import { PLACE_TITLES, setOpenOwnChat, setOpenOwnChatTitle, useOpenOwnChat, useOwnChatForProject, useRenameAsk } from "./loungePlace";
import { LoadingBubble } from "../LoadingState";
import { useWorkspaceSidebar } from "./ChatWorkspace";
import { isIPhoneApp } from "@/lib/phone/chatSurface";
import { useIPhoneChatRows } from "./IPhoneChatRows";

type Status = "loading" | "ready" | "error";
type SidebarChat = OwnChat & { unlinked?: true };
type RenameStatus = "editing" | "saving" | "saved" | "error";


export default function ProductHome({
  onOpenSpeaking,
  activeChat,
  structure,
  people = [],
  onOpenPerson,
  onOpenProject,
  onRemoveProject,
  onOpenOwnSection,
  knownProjects,
  onProjects,
  onOwnChatsLoaded,
  pendingProjects = [],
  onOpenPendingProject,
  resumeChat = false,
}: {
  onOpenSpeaking: () => void;
  activeChat?: string;
  structure?: { layout: ChatStructure | null; change: (action: ChangeStructure) => Promise<boolean> };
  people?: readonly Chat[];
  onOpenPerson?: (chat: Chat) => void;
  onOpenProject: (project: TrainingArc) => void;
  onRemoveProject?: (arcId: string) => void;
  onOpenOwnSection?: (name: string) => void;
  /** A page that already has the project list. Absent: read it. */
  knownProjects?: TrainingArc[];
  onProjects?: (projects: TrainingArc[]) => void;
  onOwnChatsLoaded?: (ready: boolean) => void;
  pendingProjects?: readonly PendingProjectTake[];
  onOpenPendingProject?: (take: PendingProjectTake) => void;
  resumeChat?: boolean;
}) {
  const locale = useUiLocale();
  const userId = useUserId();
  const phone = useWorkspaceSidebar()?.iphone === true;
  const rowsRef = useIPhoneChatRows(phone);
  const [projects, setProjects] = useState<TrainingArc[]>(() => (knownProjects ?? []).filter((project) => !project.archived));
  const [status, setStatus] = useState<Status>(knownProjects ? "ready" : "loading");
  const { layout = null, change = unavailableChange } = structure ?? {};
  const [attempt, setAttempt] = useState(0);
  const [creating, setCreating] = useState(false);
  const [createFailed, setCreateFailed] = useState(false);
  const [chatData, setChatData] = useState<ChatDataSelection | null>(null);
  const [ownChats, setOwnChats] = useState<OwnChat[] | null>(null);
  const edits = useRef(0);
  const [chatsFailed, setChatsFailed] = useState(false);
  const [titleRevision, setTitleRevision] = useState(0);
  useEffect(() => {
    const refresh = () => setTitleRevision((revision) => revision + 1);
    window.addEventListener(OWN_CHAT_TITLED_EVENT, refresh);
    return () => window.removeEventListener(OWN_CHAT_TITLED_EVENT, refresh);
  }, []);
  useEffect(() => {
    let live = true;
    const version = edits.current;
    setChatsFailed(false);
    void listOwnChats().catch(() => null).then((list) => {
      if (!live || edits.current !== version) return;
      if (list) setOwnChats(list);
      else setChatsFailed(true);
    });
    return () => { live = false; };
  }, [attempt, projects.length, titleRevision]);
  const editChats: typeof setOwnChats = (next) => {
    edits.current += 1;
    setOwnChats(next);
  };
  const ownChatsLoaded = ownChats !== null;
  useEffect(() => { onOwnChatsLoaded?.(ownChatsLoaded); }, [onOwnChatsLoaded, ownChatsLoaded]);

  useEffect(() => {
    if (knownProjects) return;
    let active = true;
    setStatus("loading");
    void takeTrainings().then((list) => {
      if (!active) return;
      if (list === null) {
        setStatus("error");
        return;
      }
      setProjects(list.filter((project) => !project.archived));
      setStatus("ready");
    });
    const unsubscribe = subscribeToProjectTrainings((list) => {
      active = false;
      setProjects(list.filter((project) => !project.archived));
      setStatus("ready");
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [attempt, knownProjects]);
  useEffect(() => { onProjects?.(projects); }, [onProjects, projects]);

  const title = layout?.published_chat?.name;
  const showOwn = title && layout?.builder === "active";
  const selectedProject = activeChat?.startsWith("project:") ? activeChat.slice("project:".length) : "";
  const selectedOwner = useOwnChatForProject(selectedProject);
  const visibleOwnChats = sidebarOwnChats(ownChats, projects, pendingProjects, layout, selectedOwner, selectedProject);
  const pendingRows = unmatchedPendingProjects(pendingProjects, projects, ownChats);
  const pending = pendingRows.map((take) => (
    <HomeRow key={take.key} id={`pending:${take.key}`} title={take.topic}
      circle={<LetterCircle id={take.key} name={take.topic} size={24} />}
      active={activeChat === `pending:${take.key}`} onOpen={() => onOpenPendingProject?.(take)} />
  ));
  const newChat = async () => {
    setCreating(true);
    setCreateFailed(false);
    const made = await createOwnChat(uiText(locale, "newChat"), userId ? protectedDrafts(userId) : []).catch(() => null);
    setCreating(false);
    if (!made) { setCreateFailed(true); return; }
    editChats((list) => [made, ...(list ?? []).filter((item) => item.id !== made.id)]);
    setOpenOwnChat(made.id);
    onOpenSpeaking();
    window.dispatchEvent(new Event(LOUNGE_THREAD_MERGED_EVENT));
  };

  const addChat = <button type="button" data-new-chat onClick={() => void newChat()} disabled={creating || !ownChatsLoaded} aria-busy={creating || undefined}
    className={phone ? "flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-foreground font-semibold text-background disabled:opacity-50" :
      "flex min-h-10 w-full items-center gap-2 rounded-lg px-2 text-left text-sm text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-60"}>
    {phone && creating ? <LoadingBubble size={19} /> : <Plus size={phone ? 19 : 16} aria-hidden />}
    {uiText(locale, "newChat")}
  </button>;
  const failure = createFailed ? <p role="alert" className="px-2 text-sm text-record">{locale === "pl" ? "Nie udało się otworzyć nowego czatu." : "Couldn’t open a new chat."}</p> : null;

  if (chatData) return <div data-chat-sidebar-content className="flex min-h-0 flex-1 flex-col overflow-y-auto px-2">
    <button type="button" className="min-h-11 px-2 text-left text-sm" onClick={() => setChatData(null)}>
      {locale === "pl" ? "Wróć do czatów" : "Back to chats"}
    </button>
    <ProjectsCard selection={chatData} onChanged={() => {
      setAttempt((value) => value + 1);
      void refreshProjectTrainings();
    }} />
  </div>;

  return (
    <div data-product-home data-chat-sidebar-content className="flex min-h-0 flex-1 flex-col">
      <nav ref={rowsRef} data-chat-list aria-label={uiText(locale, "chatsNavigation")} className="min-h-0 flex-1 overflow-y-auto px-2 pb-3 pt-1">
          {showOwn ? <PublishedChatRow title={title} change={change} activeChat={activeChat}
            onOpenSection={onOpenOwnSection} /> : null}
          <ChatListStatus status={chatsFailed ? "error" : !ownChatsLoaded ? "loading" : status}
            locale={locale} onRetry={() => setAttempt((value) => value + 1)} />
          {pending}
          {ownChatsLoaded ? (
            <OwnChatList chats={visibleOwnChats} setChats={editChats} projects={projects} setProjects={setProjects}
              activeChat={activeChat} locale={locale} onRemoveProject={onRemoveProject}
              resumeChat={resumeChat} resumeOwner={status === "loading" ? null : userId}
              pendingProjects={pendingProjects} onOpenPendingProject={onOpenPendingProject}
              onOpenSpeaking={onOpenSpeaking} onOpenProject={onOpenProject} onChatData={phone ? undefined : setChatData} />
          ) : null}
          {onOpenPerson ? people.filter((chat) => !isRetiredSidebarChat(chat)).map((chat) => <HomeRow key={chat.id} id={chat.id} title={chat.title} person
            circle={<LetterCircle id={chat.id} name={chat.title} size={24} />}
            active={activeChat === `person:${chat.id}`} onOpen={() => onOpenPerson(chat)} />) : null}
          {!phone && <>{addChat}{failure}</>}
      </nav>
      {phone ? <div className="iphone-new-chat">{failure}{addChat}</div>
        : <ArchiveShortcut ready={ownChatsLoaded} onOpen={() => setChatData("archived")} />}
    </div>
  );
}

function ArchiveShortcut({ ready, onOpen }: { ready: boolean; onOpen: () => void }) {
  const locale = useUiLocale();
  if (!ready || isIPhoneApp()) return null;
  return <button type="button" className="mx-2 flex min-h-10 shrink-0 items-center gap-2 rounded-lg px-2 text-left text-sm text-muted-foreground hover:bg-accent"
    onClick={onOpen}><Archive size={16} aria-hidden />
    {locale === "pl" ? "Zarchiwizowane czaty" : "Archived chats"}
  </button>;
}

const unavailableChange = async () => false;

function isRetiredSidebarChat(chat: Chat): boolean {
  return /^(?:warm[\s\u2010-\u2015-]*up|rozgrzewka|tset)$/i.test(chat.title.trim());
}

function sidebarOwnChats(ownChats: OwnChat[] | null, projects: readonly TrainingArc[],
  pendingProjects: readonly PendingProjectTake[], layout: ChatStructure | null, selectedOwner: string | null,
  selectedProject: string): SidebarChat[] {
  const ownWithProject = ownChats?.map((chat) => selectedOwner === chat.id && selectedProject
    ? { ...chat, arcId: selectedProject } : chat) ?? [];
  const visibleOwnChats: SidebarChat[] = ownWithProject.filter((chat) =>
    isActiveOwnChat(chat, projects, layout) || (!chat.archived && pendingProjects.some((take) => take.chatId === chat.id)));
  if (ownChats) {
    const linked = new Set(ownWithProject.map((chat) => chat.arcId));
    for (const project of projects) {
      if (!linked.has(project.arcId)) visibleOwnChats.push({
        id: project.arcId, title: project.topic, arcId: project.arcId, section: null, lastUsedAt: null, unlinked: true,
      });
    }
  }
  return visibleOwnChats;
}

function isActiveOwnChat(chat: OwnChat, projects: readonly TrainingArc[], layout: ChatStructure | null): boolean {
  if (chat.archived) return false;
  if (chat.section === "speaking" && layout && layout.coach !== "active") return false;
  // The chats list retains the chat's identity when the active projects feed
  // drops an archived project. A linked chat still needs an active project.
  return !chat.arcId || projects.some((project) => project.arcId === chat.arcId);
}

function unmatchedPendingProjects(pending: readonly PendingProjectTake[], projects: readonly TrainingArc[], chats: OwnChat[] | null) {
  return pending.filter((take) => {
    if (take.chatId && chats?.some((chat) => chat.id === take.chatId)) return false;
    if (take.projectId && (!chats || chats.some((chat) => chat.arcId === take.projectId))) return false;
    return !projects.some((project) => project.arcId === take.projectId || project.takes.some(
      (item) => item.uploadKey === take.key || item.sessionId === take.sessionId,
    ));
  });
}

function ChatListStatus({ status, locale, onRetry }: { status: Status; locale: UiLocale; onRetry: () => void }) {
  if (status === "loading") return <ChatsLoading locale={locale} />;
  if (status === "error") return <HomeError locale={locale} onRetry={onRetry} />;
  return null;
}

/** Its name in the person's language while it keeps the name it started with. */
function ownChatTitle_(chat: OwnChat, locale: UiLocale): string {
  if (chat.section === "speaking" && ["Speaking coach", "New chat"].includes(chat.title)) return uiText(locale, "newChat");
  if (chat.section && chat.title === PLACE_TITLES[chat.section]) return PLACE_TITLES[chat.section];
  return chat.title;
}

const selectionKey = (owner: string) => `willab.selected-personal-chat:${owner}`;

function readChatSelection(owner: string, chats: readonly SidebarChat[]) {
  try {
    const id = sessionStorage.getItem(selectionKey(owner));
    return chats.find((chat) => chat.id === id && !chat.unlinked);
  } catch {
    return undefined;
  }
}

function keepChatSelection(owner: string, chatId: string) {
  try {
    if (sessionStorage.getItem(selectionKey(owner)) !== chatId) sessionStorage.setItem(selectionKey(owner), chatId);
  } catch { /* History still opens from the sidebar when storage is disabled. */ }
}

/** The speaker's own chats, one flat list (backend N700): every chat the
 *  same kind, a project chat among them; "New chat" at the end. */
export function OwnChatList({ chats, setChats, projects, setProjects, activeChat, locale, onRemoveProject, onOpenSpeaking, onOpenProject,
  pendingProjects = [], onOpenPendingProject, resumeChat, resumeOwner, onChatData }: {
  chats: SidebarChat[];
  setChats: Dispatch<SetStateAction<OwnChat[] | null>>;
  projects: TrainingArc[];
  setProjects: Dispatch<SetStateAction<TrainingArc[]>>;
  activeChat?: string;
  locale: UiLocale;
  onRemoveProject?: (arcId: string) => void;
  onOpenSpeaking: () => void;
  onOpenProject: (project: TrainingArc) => void;
  pendingProjects?: readonly PendingProjectTake[];
  onOpenPendingProject?: (take: PendingProjectTake) => void;
  resumeChat?: boolean;
  resumeOwner?: string | null;
  onChatData?: (selection: ChatDataSelection) => void;
}) {
  const open = useOpenOwnChat();
  const [editing, setEditing] = useState<{ id: string; value: string; status: RenameStatus } | null>(null);
  const plain = chats.find((chat) => !chat.arcId) ?? null;
  const projectOf = (chat: OwnChat) => (chat.arcId ? projects.find((p) => p.arcId === chat.arcId) ?? null : null);
  const pendingFor = (chatId: string) => pendingProjects.find((take) => take.chatId === chatId);
  const openChat = (chat: SidebarChat) => {
    setOpenOwnChat(chat.unlinked ? null : chat.id, chat.arcId);
    const project = projectOf(chat);
    const pending = pendingFor(chat.id);
    if (project) onOpenProject(project);
    else if (pending && onOpenPendingProject) onOpenPendingProject(pending);
    else onOpenSpeaking();
  };
  const restored = useRef<string | null>(null);
  useEffect(() => {
    if (resumeChat && !resumeOwner) return;
    if (resumeChat && resumeOwner && restored.current !== resumeOwner) {
      restored.current = resumeOwner;
      const previous = activeChat === "coach" ? readChatSelection(resumeOwner, chats) : undefined;
      // A client-side return from Settings can keep the chat ID in memory
      // even though the conversation pane has been remounted in its default state.
      if (previous && (!open || open === previous.id)) { openChat(previous); return; }
    }
    const arc = activeChat?.startsWith("project:") ? activeChat.slice("project:".length) : null;
    const mine = chats.find((chat) => arc ? chat.arcId === arc : chat.id === open);
    if (arc && mine && !mine.unlinked) setOpenOwnChat(mine.id, arc);
    if (activeChat === "coach" && (!mine || mine.arcId && !pendingFor(mine.id))) {
      setOpenOwnChat(plain?.id ?? null);
    }
    if (resumeChat && resumeOwner && mine && !mine.unlinked) keepChatSelection(resumeOwner, mine.id);
  });
  const openTitle = (() => { const chat = chats.find((c) => c.id === open); return chat ? ownChatTitle_(chat, locale) : null; })();
  useEffect(() => { setOpenOwnChatTitle(openTitle); }, [openTitle]);
  // A tap on the open chat's name renames it here, in its row.
  const sidebar = useWorkspaceSidebar();
  const renameAsk = useRenameAsk();
  const seenAsk = useRef(renameAsk);
  useEffect(() => {
    if (renameAsk === seenAsk.current) return;
    seenAsk.current = renameAsk;
    if (!open || !openTitle) return;
    sidebar?.show();
    setEditing({ id: open, value: openTitle, status: "editing" });
  }, [renameAsk, open, openTitle, sidebar]);
  const save = async (chat: SidebarChat, value: string) => {
    const title = value.trim();
    if (!title) return;
    setEditing({ id: chat.id, value: title, status: "saving" });
    const project = projectOf(chat);
    if (chat.unlinked && project) {
      const named = await renameProject(project.arcId, title).catch(() => null);
      if (named) setProjects((list) => list.map((p) => p.arcId === project.arcId ? { ...p, topic: named } : p));
      setEditing({ id: chat.id, value: named ?? title, status: named ? "saved" : "error" });
      if (named) window.setTimeout(() => setEditing((row) => row?.id === chat.id && row.status === "saved" ? null : row), 900);
      return;
    }
    const renamed = await renameOwnChat(chat.id, title).catch(() => null);
    if (!renamed) { setEditing({ id: chat.id, value: title, status: "error" }); return; }
    if (project) {
      const named = await renameProject(project.arcId, title).catch(() => null);
      if (named) setProjects((list) => list.map((p) => (p.arcId === project.arcId ? { ...p, topic: named } : p)));
    }
    setChats((list) => list?.map((c) => (c.id === chat.id ? renamed : c)) ?? list);
    setEditing(null);
  };
  const renderChat = (chat: SidebarChat) => {
      const project = projectOf(chat);
      const title = ownChatTitle_(chat, locale);
      if (editing?.id === chat.id) {
        return <OwnChatEditRow key={chat.id} id={chat.id} title={title} locale={locale} value={editing.value} status={editing.status}
          onChange={(value) => setEditing({ id: chat.id, value, status: "editing" })}
          onCancel={() => setEditing(null)} onSave={() => void save(chat, editing.value)} />;
      }
      const rename: RowMenuAction = {
        label: uiText(locale, "projectEdit"), icon: Pencil, failedLabel: uiText(locale, "projectEditFailed"),
        onRun: async () => { setEditing({ id: chat.id, value: title, status: "editing" }); return true; },
      };
      const archive: RowMenuAction = {
        label: uiText(locale, "projectArchive"), icon: Archive, destructive: true, failedLabel: uiText(locale, "projectArchiveFailed"),
        onRun: async () => {
          if (project) return archiveProjectRow(project, setProjects, onRemoveProject);
          const archived = await archiveOwnChat(chat.id, true).catch(() => null);
          if (!archived?.archived) return false;
          setChats((list) => list?.map((row) => row.id === chat.id ? archived : row) ?? list);
          return true;
        },
      };
      const pending = pendingProjects.find((take) => take.chatId === chat.id);
      const dataAction: RowMenuAction = {
        label: locale === "pl" ? "Dane czatu" : "Chat data", icon: Database,
        onRun: async () => { onChatData?.({ chatId: chat.id, arcId: chat.arcId }); return true; },
      };
      const active = project ? activeChat === `project:${project.arcId}`
        : activeChat === "coach" && open === chat.id || Boolean(pending && activeChat === `pending:${pending.key}`);
      return <HomeRow key={chat.id} id={chat.id} title={title} section={chat.section ?? undefined} arc={chat.arcId ?? undefined}
        circle={project ? <ProjectCircle project={project} />
          : <LetterCircle id={chat.id} name={title} size={24} />}
        active={active}
        subtitle={project?.deletion ? uiText(locale, "projectDeletionPending") : null}
        disabled={Boolean(project?.deletion)}
        actions={!project?.deletion ? <ProjectRowMenu label={title}
          menuAriaLabel={uiTextWith(locale, "projectMoreOptions", { name: title })}
          actions={[rename, archive, ...(onChatData ? [dataAction] : [])]} /> : null}
        onOpen={() => openChat(chat)} />;
  };
  return <div data-own-chats>{chats.map(renderChat)}</div>;
}

/** Renaming one own chat in place: the field, Cancel and the save. */
function OwnChatEditRow({ id, title, locale, value, status, onChange, onCancel, onSave }: {
  id: string; title: string; locale: UiLocale; value: string; status: RenameStatus;
  onChange: (value: string) => void; onCancel: () => void; onSave: () => void;
}) {
  return <ProjectEditRow project={{ arcId: id, topic: title } as TrainingArc} locale={locale} value={value} status={status}
    onChange={onChange} onCancel={onCancel} onSave={onSave} />;
}

async function archiveProjectRow(
  project: TrainingArc,
  setProjects: Dispatch<SetStateAction<TrainingArc[]>>,
  onRemove?: (arcId: string) => void,
): Promise<boolean> {
  const ok = await archiveProject(project.arcId).catch(() => false);
  if (ok) {
    setProjects((list) => list.filter((item) => item.arcId !== project.arcId));
    onRemove?.(project.arcId);
  }
  return ok;
}

const PROJECT_ICON_TONES = ["#244FC5", "#FF6A14", "#E8A317"] as const;

function projectIconTone(identity: string): (typeof PROJECT_ICON_TONES)[number] {
  let hash = 0;
  for (let index = 0; index < identity.length; index += 1) {
    hash = (hash * 31 + identity.charCodeAt(index)) >>> 0;
  }
  return PROJECT_ICON_TONES[hash % PROJECT_ICON_TONES.length];
}

/** True after an enabled element first enters the viewport. Browsers without
 * IntersectionObserver keep the compatible eager behaviour after mount. */
function useVisibleOnce(ref: RefObject<HTMLElement | null>, enabled: boolean): boolean {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (visible || !enabled) return;
    const element = ref.current;
    if (!element) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      setVisible(true);
      observer.disconnect();
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [enabled, ref, visible]);
  return visible;
}

/** A project keeps one palette colour for its identity. An uploaded deck uses
 * page one from the already-served `coverRef`; PdfPage shares its document
 * cache across every preview of that URL and only mounts when its row enters
 * the viewport. The colour stays underneath while the PDF waits, loads and if
 * it cannot be drawn, so the row never returns to an empty grey placeholder. */
function ProjectCircle({ project }: { project: Pick<TrainingArc, "arcId" | "coverRef"> }) {
  const tone = projectIconTone(project.arcId);
  const iconRef = useRef<HTMLSpanElement | null>(null);
  const showSlide = useVisibleOnce(iconRef, project.coverRef !== null);
  return (
    <span
      ref={iconRef}
      aria-hidden
      data-project-icon={project.arcId}
      data-project-icon-source={project.coverRef ? "slide" : "palette"}
      className="relative size-6 shrink-0 overflow-hidden rounded-full"
      style={{ backgroundColor: tone }}
    >
      {project.coverRef && showSlide ? (
        <span
          data-project-icon-slide=""
          className="absolute -inset-0.5 scale-110 overflow-hidden blur-[1.25px] saturate-75"
        >
          <PdfPage
            url={project.coverRef}
            pageIndex={0}
            fit
            className="h-full w-full [&>div]:hidden [&>canvas]:!h-full [&>canvas]:!w-full [&>canvas]:!rounded-none [&>canvas]:!object-cover"
          />
        </span>
      ) : null}
      <span className="pointer-events-none absolute inset-0 bg-black/[0.06]" />
    </span>
  );
}

function PublishedChatRow({ title, change, activeChat, onOpenSection }: {
  title: string; change: (action: ChangeStructure) => Promise<boolean>;
  activeChat?: string; onOpenSection?: (name: string) => void;
}) {
  const actions: RowMenuAction[] = [
    { label: "Archive", icon: Archive, destructive: true, onRun: () => change({ action: "archive", section: "builder" }) },
  ];
  return <HomeRow id="own-chat" title={title} circle={<OwnAvatar id="own-chat" name={title} size={24} />}
    onOpen={() => onOpenSection?.(title)} active={activeChat === "built:main"}
    actions={<ProjectRowMenu label={title} actions={actions} />} />;
}

function HomeRow({
  id,
  title,
  circle,
  arc,
  section,
  person,
  active = false,
  subtitle = null,
  actions = null,
  disabled = false,
  onOpen,
}: {
  id: string;
  title: string;
  circle?: ReactNode;
  arc?: string;
  section?: string;
  person?: boolean;
  active?: boolean;
  subtitle?: string | null;
  actions?: ReactNode;
  disabled?: boolean;
  onOpen: () => void;
}) {
  return (
    <div data-home-row={id} data-chat-arc={arc} data-chat-section={section} data-chat-person={person ? "" : undefined} className={`flex min-w-0 items-center rounded-lg pr-1 ${active ? "bg-[#f8f1ea] dark:bg-[#3c3028]" : "hover:bg-accent"}`}>
      <button type="button" data-chat-row={id} aria-current={active ? "page" : undefined}
        title={title} disabled={disabled} onClick={onOpen}
        className="flex min-h-10 min-w-0 flex-1 items-center gap-2.5 rounded-lg px-2 text-left text-[13.5px] font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60">
        {circle}
        <span className="min-w-0 flex-1">
          <span className="block truncate">{title}</span>
          {subtitle ? <span className="block text-xs font-normal text-muted-foreground">{subtitle}</span> : null}
        </span>
      </button>
      {actions}
    </div>
  );
}

function HomeError({ locale, onRetry }: { locale: UiLocale; onRetry: () => void }) {
  return (
    <div data-chat-list-error className="flex flex-col items-start gap-2 px-3 py-4">
      <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
        <VoiceMark size={20} />
        <span>{locale === "pl" ? "Nie udało się załadować czatów." : "Couldn’t load your chats."}</span>
      </div>
      <button type="button" onClick={onRetry} className="text-[13px] text-foreground underline underline-offset-2">
        {uiText(locale, "tryAgain")}
      </button>
    </div>
  );
}

function ChatsLoading({ locale }: { locale: UiLocale }) {
  return (
    <div data-chat-list-loading role="status" className="flex min-h-[56px] items-center gap-2 px-3 text-[13px] text-muted-foreground">
      <VoiceMark size={20} />
      <span>{uiText(locale, "loading")}</span>
    </div>
  );
}

function ProjectEditRow({
  project,
  locale,
  value,
  status,
  onChange,
  onCancel,
  onSave,
}: {
  project: TrainingArc;
  locale: UiLocale;
  value: string;
  status: RenameStatus;
  onChange: (value: string) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const busy = status === "saving" || status === "saved";

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  return (
    <div data-project-edit-row={project.arcId} className="flex min-w-0 flex-col gap-1.5 py-1">
      <div className="min-w-0">
        <label htmlFor={`project-name-${project.arcId}`} className="sr-only">
          {uiText(locale, "projectEdit")} {project.topic}
        </label>
        <input
          ref={inputRef}
          id={`project-name-${project.arcId}`}
          data-project-name-input=""
          aria-label={`${uiText(locale, "projectEdit")} ${project.topic}`}
          value={value}
          disabled={busy}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              onSave();
            } else if (event.key === "Escape" && !busy) {
              onCancel();
            }
          }}
          className="h-11 w-full rounded-2xl border border-border bg-background px-3 text-[16px] text-foreground outline-none focus:border-foreground disabled:opacity-60"
        />
        {status === "saving" ? <span role="status" className="text-[12px] text-muted-foreground">{uiText(locale, "loading")}</span> : null}
        {status === "saved" ? <span role="status" className="text-[12px] text-muted-foreground">{COACH_PANEL_COPY.saved}</span> : null}
        {status === "error" ? <span role="alert" className="text-[12px] text-record">{uiText(locale, "projectEditFailed")}</span> : null}
      </div>
      {!busy ? (
        <div className="flex flex-wrap justify-end gap-1">
          <button type="button" onClick={onCancel} className="min-h-9 rounded-lg border border-border px-2 text-xs font-medium">
            {uiText(locale, "cancel")}
          </button>
          <button type="button" onClick={onSave} disabled={!value.trim()} className="min-h-9 rounded-lg bg-foreground px-2 text-xs font-semibold text-background disabled:opacity-50">
            {uiText(locale, "projectEdit")}
          </button>
        </div>
      ) : null}
    </div>
  );
}
