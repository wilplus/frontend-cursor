"use client";

import { useEffect, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import type { AnswerFor } from "@/lib/willab/chatAnswer";
import type { Chat } from "@/services/api/chats";
import type { TrainingArc } from "@/services/api/trainings";
import { useUiLocale } from "@/components/ui/UiLocaleProvider";
import { uiText } from "@/lib/uiLocale";
import LoadingState from "../LoadingState";
import { useBackStop } from "../useBackDismiss";
import ProductHome from "./ProductHome";
import BuiltChatSection from "./BuiltChatSection";
import { setOpenChat, setOpenOwnChat, setOpenPlace, useOpenOwnChat } from "./loungePlace";
import { TopBar } from "./TopBar";
import type { MemberChatContent } from "./ChatThread";
import { WillMark } from "./ChatList";
import { useChatList, useChatsDecided, useForgetChatsSignedOut } from "./useChats";
import { useChatStructure } from "./useChatStructure";
import type { PendingProjectTake } from "../usePendingProjectTakes";

const loading = () => <LoadingState placement="surface" />;
const ChatThread = dynamic(() => import("./ChatThread"), { ssr: false, loading });
const InquiryThread = dynamic(() => import("./InquiryThread"), { ssr: false, loading });

type Destination =
  | { kind: "coach" }
  | { kind: "built"; name: string }
  | { kind: "person"; chat: Chat };

type Options = {
  resumeChat?: boolean;
  activeProject?: TrainingArc | null;
  pendingProjectKey?: string;
  pendingProjects?: PendingProjectTake[];
  onOpenPendingProject?: (take: PendingProjectTake) => void;
  navigate?: (action: () => void) => void;
  onLeaveProject?: () => void;
  onOpenProject?: (project: TrainingArc) => void;
  onRemoveProject?: (arcId: string) => void;
};

type ChatsDoor = {
  enabled: boolean;
  waiting: boolean;
  activeChat: string;
  opened: number;
  sidebar: ReactNode;
  heading: ReactNode;
  pane: ReactNode;
  takeRoom: string | null;
  hosted: ((render: (content: MemberChatContent) => ReactNode) => ReactNode) | null;
  loungeCovered: boolean;
  projects: TrainingArc[];
  speakingActive: boolean;
};

function chatKey(destination: Destination): string {
  if (destination.kind === "person") return `person:${destination.chat.id}`;
  if (destination.kind === "built") return "built:main";
  return destination.kind;
}

function conversationStatus(destination: Destination, project: TrainingArc | null | undefined,
  enabled: boolean, coachAvailable: boolean, pendingProjectKey?: string) {
  const projectOpen = Boolean(project || pendingProjectKey);
  const takesChat = destination.kind === "person" && destination.chat.takes && !destination.chat.inquiry ? destination.chat : null;
  const speakingActive = enabled && destination.kind === "coach" && coachAvailable;
  const takesChatId = !projectOpen && enabled ? takesChat?.id ?? null : null;
  return {
    takesChat, takesChatId, speakingActive,
    place: speakingActive || projectOpen || takesChatId ? "speaking" as const : null,
    loungeCovered: projectOpen || (enabled && !speakingActive && !takesChat),
    coachHeading: speakingActive && !projectOpen,
  };
}

export function useChatsDoor(onRecordAnswer?: (answer: AnswerFor) => void, options?: Options): ChatsDoor {
  const decided = useChatsDecided();
  const enabled = decided === true;
  const locale = useUiLocale();
  const { chats: people, reload: reloadPeople } = useChatList(enabled);
  useForgetChatsSignedOut(decided);

  const [opened, setOpened] = useState(0);
  const didOpen = () => setOpened(value => value + 1);
  const [destination, setDestination] = useState<Destination>({ kind: "coach" });
  const [projects, setProjects] = useState<TrainingArc[]>([]);
  const [ownChatsLoaded, setOwnChatsLoaded] = useState(false);
  const ownChat = useOpenOwnChat();
  const structure = useChatStructure();
  const { layout, change } = structure;
  const project = options?.activeProject;
  const pendingKey = options?.pendingProjectKey;
  const hasPersonalChat = ownChatsLoaded ? Boolean(ownChat) : layout?.coach !== "archived" && layout?.coach !== "deleted";
  const { takesChat, takesChatId, speakingActive, place, loungeCovered, coachHeading } =
    conversationStatus(destination, project, enabled, hasPersonalChat, pendingKey);
  useEffect(() => {
    setOpenChat(takesChatId);
    setOpenPlace(place);
    return () => { setOpenPlace(null); setOpenChat(null); };
  }, [takesChatId, place]);
  useBackStop(enabled);

  useEffect(() => {
    if (layout && destination.kind === "built" && (layout.builder !== "active" || !layout.published_chat)) {
      setDestination({ kind: "coach" });
    }
  }, [destination, layout]);

  const navigate = options?.navigate ?? ((action: () => void) => action());
  function open(next: Destination) {
    navigate(() => {
      options?.onLeaveProject?.();
      setDestination(next);
      didOpen();
    });
  }
  const openCoach = () => open({ kind: "coach" });
  function openProject(arc: TrainingArc) {
    if (arc.archived || arc.deletion) return;
    if (project?.arcId === arc.arcId) { navigate(didOpen); return; }
    navigate(() => {
      setDestination({ kind: "coach" });
      options?.onOpenProject?.(arc);
      didOpen();
    });
  }
  const openedPerson = (chat: Chat) => open({ kind: "person", chat });
  const activeChat = pendingKey ? `pending:${pendingKey}` : project ? `project:${project.arcId}` : chatKey(destination);
  const heading = coachHeading ?
    <TopBar ownChat title={uiText(locale, "newChat")} circle={<WillMark size={32} />} /> : null;

  const openPersonById = (id: string) => {
    const next = people?.find((chat) => chat.id === id);
    if (next) openedPerson(next);
  };
  const hosted = takesChatId && takesChat ? (render: (content: MemberChatContent) => ReactNode) =>
    <ChatThread key={takesChatId} chat={takesChat} onBack={openCoach} onOpenChat={openPersonById}
      onRecordAnswer={onRecordAnswer} renderConversation={render} /> : null;

  return {
    enabled,
    waiting: decided === null,
    activeChat,
    opened,
    loungeCovered,
    takeRoom: takesChatId,
    hosted,
    speakingActive,
    projects: projects.filter((arc) => !arc.archived && !arc.deletion),
    heading,
    sidebar: enabled ? <ProductHome
      activeChat={activeChat}
      resumeChat={options?.resumeChat}
      structure={structure}
      people={people ?? []}
      onProjects={setProjects}
      onOwnChatsLoaded={setOwnChatsLoaded}
      pendingProjects={options?.pendingProjects}
      onOpenPendingProject={(take) => navigate(() => {
        setDestination({ kind: "coach" });
        options?.onOpenPendingProject?.(take);
        didOpen();
      })}
      onOpenPerson={(chat) => { setOpenOwnChat(null); openedPerson(chat); }}
      onOpenSpeaking={openCoach}
      onOpenProject={openProject}
      onRemoveProject={options?.onRemoveProject}
      onOpenOwnSection={(name) => { setOpenOwnChat(null); open({ kind: "built", name }); }}
    /> : null,
    pane: enabled && !project && !pendingKey && !hosted ? <ConversationPane
      destination={destination}
      layout={layout}
      onBack={openCoach}
      onOpenPerson={openPersonById}
      onPersonGone={() => { reloadPeople(); openCoach(); }}
      onRecordAnswer={onRecordAnswer}
    /> : null,
  };
}

function ConversationPane({ destination, layout, onBack, onOpenPerson, onPersonGone, onRecordAnswer }: {
  destination: Destination;
  layout: ReturnType<typeof useChatStructure>["layout"];
  onBack: () => void;
  onOpenPerson: (id: string) => void;
  onPersonGone: () => void;
  onRecordAnswer?: (answer: AnswerFor) => void;
}) {
  if (destination.kind === "built") return (
    <BuiltChatSection key={chatKey(destination)} {...destination} mainId={layout?.main_chat_id}
      published={layout?.published_chat} onBack={onBack} />
  );
  if (destination.kind !== "person") return null;
  const { chat } = destination;
  if (chat.inquiry) return <InquiryThread key={chat.id} chat={chat} inquiry={chat.inquiry}
    onBack={onBack} onGone={onPersonGone} onRecordAnswer={onRecordAnswer} />;
  return <ChatThread key={chat.id} chat={chat} onBack={onBack}
    onOpenChat={onOpenPerson} onRecordAnswer={onRecordAnswer} />;
}
