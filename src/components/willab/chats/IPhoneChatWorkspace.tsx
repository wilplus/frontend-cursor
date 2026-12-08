"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Check, ChevronLeft, Globe2, Search } from "lucide-react";
import { AccountMenu } from "@/components/dashboard/DashboardHeader";
import { useAppMenuData } from "@/hooks/useAppMenuData";
import { useUiLocaleController } from "@/components/ui/UiLocaleProvider";
import DumpPullBar from "../DumpPullBar";
import { useBackDismiss } from "../useBackDismiss";
import { ChatArtifactScope } from "./ChatArtifact";
import { WorkspaceSidebar } from "./ChatWorkspace";
import { useOpenOwnChat } from "./loungePlace";
import { PHONE_CHAT_COPY } from "./iPhoneChatCopy";
import IPhoneChatSearch from "./IPhoneChatSearch";
import IPhoneNavigation from "./IPhoneNavigation";
import { useLegacyChatBack } from "./useLegacyChatBack";
import { IPhoneSearchTarget, type MessageHit } from "./IPhoneSearchTarget";
import "./iPhoneChat.css";

type Page = "list" | "thread";
type Panel = "search" | "settings";
function useRevealMessage(root: React.RefObject<HTMLDivElement | null>, hit: MessageHit | null, visible: boolean, done: () => void) {
  useEffect(() => {
    const node = root.current;
    if (!hit || !node || !visible) return;
    const reveal = () => {
      const match = Array.from(node.querySelectorAll<HTMLElement>("[data-search-anchor], [data-search-message], [data-project-message]"))
        .find(el => (el.dataset.searchAnchor ?? el.dataset.searchMessage ?? el.dataset.projectMessage) === hit.id);
      const target = match?.hasAttribute("data-search-anchor") ? match.nextElementSibling : match;
      const drawn = target?.getClientRects().length ? target : target?.querySelector("[data-bubble]");
      if (!drawn || !drawn.getClientRects().length) return false;
      drawn.scrollIntoView({ block: "center" });
      done();
      return true;
    };
    if (reveal()) return;
    const observer = new MutationObserver(() => { if (reveal()) observer.disconnect(); });
    observer.observe(node, { subtree: true, childList: true });
    return () => observer.disconnect();
  }, [root, hit, visible, done]);
}

export default function IPhoneChatWorkspace({ sidebar, viewKey, opened = 0, suspended, direct, navigate, children }: {
  sidebar: ReactNode; viewKey: string; opened?: number; suspended?: boolean; direct?: boolean;
  navigate?: (action: () => void) => void; children: ReactNode;
}) {
  const { locale, setLocale } = useUiLocaleController();
  const copy = PHONE_CHAT_COPY[locale];
  const account = useAppMenuData();
  const name = account.userName || account.userEmail || "";
  const own = useOpenOwnChat();
  const [page, setPage] = useState<Page>(direct || suspended || viewKey !== "coach" ? "thread" : "list");
  const [panels, setPanels] = useState<Panel[]>([]);
  const panel = panels.at(-1);
  const languageGroup = useRef<HTMLDivElement>(null);
  const [focusLanguage, setFocusLanguage] = useState(false);
  useLayoutEffect(() => {
    if (panel === "settings" && focusLanguage) {
      languageGroup.current?.focus({ preventScroll: true });
      languageGroup.current?.scrollIntoView?.({ block: "center" });
    }
  }, [panel, focusLanguage]);
  const last = useRef({ opened, viewKey });
  const list = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLDivElement>(null);
  const [hit, setHit] = useState<MessageHit | null>(null);
  const clearHit = useCallback(() => setHit(null), []);
  useLayoutEffect(() => {
    const changed = last.current.opened !== opened || last.current.viewKey !== viewKey;
    last.current = { opened, viewKey };
    if (changed || suspended || direct) { setPage("thread"); setPanels([]); }
  }, [direct, opened, suspended, viewKey]);
  const showList = useCallback(() => {
    const open = () => { setPage("list"); setPanels([]); setHit(null); };
    if (navigate) navigate(open); else open();
  }, [navigate]);
  const backPanel = () => setPanels(old => old.slice(0, -1));
  useBackDismiss(showList, undefined, page === "thread" && !suspended, "list");
  useBackDismiss(backPanel, undefined, panels.includes("search") && !suspended, "list");
  useBackDismiss(backPanel, undefined, panels.includes("settings") && !suspended, panels.includes("search") ? "search" : page);
  const openSettings = (language: boolean) => {
    setFocusLanguage(language);
    setPanels(old => old.at(-1) === "settings" ? old : [...old, "settings"]);
  };
  const settings = () => openSettings(false);
  const profile = <button type="button" className="iphone-profile" aria-label={copy.profile} onClick={settings}>
    {Array.from(name)[0]?.toLocaleUpperCase(locale) || <span aria-hidden>⋯</span>}
  </button>;
  const inThread = page === "thread" || Boolean(suspended);
  const threadFront = inThread && !panel;
  const workspace = useRef<HTMLDivElement>(null);
  useLegacyChatBack(workspace, panel ?? page, !suspended);
  useRevealMessage(main, hit, threadFront, clearHit);
  return <WorkspaceSidebar.Provider value={{ iphone: true, threadVisible: threadFront, needsSpace: false, show: showList, settings, profile, scope: viewKey + "/" + (own ?? "") }}>
    <div ref={workspace} data-chat-workspace data-iphone-chat className="relative flex h-full min-h-0 flex-1 flex-col bg-background">
      <div data-iphone-page="thread" hidden={!threadFront} className="relative flex min-h-0 flex-1 flex-col">
        {!suspended && <div className="iphone-thread-nav">
          <button type="button" className="iphone-back" onClick={showList}><ChevronLeft size={22} />{copy.chats}</button>
          {profile}
        </div>}
        <div ref={main} data-chat-main className="relative flex min-h-0 min-w-0 flex-1 flex-col">
          <IPhoneSearchTarget.Provider value={threadFront ? hit : null}><ChatArtifactScope.Provider value={viewKey}>{children}</ChatArtifactScope.Provider></IPhoneSearchTarget.Provider>
        </div>
      </div>
      <div ref={list} data-iphone-page="list" data-iphone-list hidden={inThread || Boolean(panel)} className="min-h-0 flex-1 flex-col">
        <DumpPullBar><IPhoneNavigation branded onProfile={settings} profile={profile}/></DumpPullBar>
        <button type="button" className="iphone-search-button" onClick={() => setPanels(["search"])}><Search size={18}/>{copy.search}</button>
        {sidebar}
      </div>
      {panels.includes("search") && <section data-iphone-page="search" hidden={panel !== "search"} className="iphone-panel">
        <IPhoneNavigation onBack={backPanel}/>
        <IPhoneChatSearch list={list} onSettings={openSettings} onOpen={(id, selected) => {
          const row = Array.from(list.current?.querySelectorAll<HTMLButtonElement>("[data-chat-row]") ?? []).find(el => el.dataset.chatRow === id);
          if (!row || row.disabled) return;
          setHit(selected ?? null);
          row.click();
        }} />
      </section>}
      {panel === "settings" && <section data-iphone-page="settings" className="iphone-panel">
        <IPhoneNavigation onBack={backPanel} backLabel={panels.includes("search") ? copy.search : copy.chats}/>
        <h1>{copy.settings}</h1>
        <AccountMenu menu={account} inline />
        <h2 className="mt-7 flex items-center gap-2 text-sm font-semibold"><Globe2 size={16}/>{copy.language}</h2>
        <div ref={languageGroup} tabIndex={-1} role="group" aria-label={copy.language} className="mt-2 overflow-hidden rounded-2xl bg-muted">
          {(["en", "pl"] as const).map(lang => <button key={lang} type="button" lang={lang} aria-pressed={lang === locale}
            className="flex min-h-12 w-full items-center justify-between px-4" onClick={() => setLocale(lang)}>
            {lang === "pl" ? "Polski" : "English"}{lang === locale && <Check size={18}/>}
          </button>)}
        </div>
      </section>}
    </div>
  </WorkspaceSidebar.Provider>;
}
