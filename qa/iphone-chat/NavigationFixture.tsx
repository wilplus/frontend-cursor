"use client";

import { useEffect, useRef, useState } from "react";
import UiLocaleProvider from "@/components/ui/UiLocaleProvider";
import IPhoneChatWorkspace from "@/components/willab/chats/IPhoneChatWorkspace";
import IPhoneNavigation from "@/components/willab/chats/IPhoneNavigation";
import { useIPhoneChatRows } from "@/components/willab/chats/IPhoneChatRows";
import ChatComposer from "@/components/willab/chats/ChatComposer";
import { ChatScroll, useWorkspaceSidebar } from "@/components/willab/chats/ChatWorkspace";

const names = ["Practice session", "Next presentation", "Voice notes"];
function Sidebar({ loading, open }: { loading: boolean; open: (name: string) => void }) {
  const ref = useIPhoneChatRows(!loading);
  return <nav ref={ref} data-chat-list className="flex-1 overflow-y-auto">
    {loading ? <div data-chat-list-loading>Opening chats</div> : names.map((name, i) =>
      <div key={name} data-home-row={name} className="flex items-center">
        <button type="button" title={name} data-chat-row={name} onClick={() => open(name)} className="flex w-full items-center">
          <span aria-hidden className="grid h-7 w-7 place-items-center rounded-full bg-muted">{i === 0 ? "P" : name[0]}</span>{name}
        </button>
      </div>)}
  </nav>;
}

function Thread({ name }: { name: string }) {
  const context = useWorkspaceSidebar();
  const [draft, setDraft] = useState("");
  return <>
    <IPhoneNavigation title={name} onBack={context?.show} profile={context?.profile} onProfile={context?.settings}/>
    <ChatScroll className="flex-1 overflow-y-auto px-5 pt-4">
      <p className="ml-auto w-fit rounded-2xl bg-muted px-4 py-3">How did my opening sound?</p>
      <p className="mt-4 max-w-xs rounded-2xl bg-muted px-4 py-3">Your opening was clear. Try pausing before the next sentence.</p>
    </ChatScroll>
    <ChatComposer phoneChat inputLabel="Message" value={draft} onValue={setDraft} onSend={() => false} />
  </>;
}

export default function NavigationFixture() {
  const [opened, setOpened] = useState(0);
  const [name, setName] = useState(names[0]);
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState("");
  const ready = useRef(false);
  useEffect(() => {
    void fetch('/navigation-qa-capture', { method: 'POST', body: 'launch' });
    const preview = new MutationObserver(() => {
      if (document.querySelector('[data-iphone-preview]')) {
        void fetch('/navigation-qa-capture', { method: 'POST', body: 'swipe' });
      }
    });
    preview.observe(document.body, { attributes: true, attributeFilter: ['data-iphone-preview'], subtree: true });
    const timer = window.setTimeout(() => { ready.current = true; setLoading(false); }, 6800);
    let frame = 0;
    let covered = false;
    let exposedWait = false;
    const record = () => {
      const cover = document.querySelector<HTMLElement>("[data-iphone-launch-cover]");
      const isCovered = !!cover && getComputedStyle(cover).display !== "none";
      if (!ready.current) {
        covered ||= isCovered;
        if (covered && !isCovered) exposedWait = true;
      }
      if (ready.current && !isCovered) {
        setResult(covered && !exposedWait ? "One launch handoff" : "Launch handoff incomplete");
      } else {
        frame = requestAnimationFrame(record);
      }
    };
    frame = requestAnimationFrame(record);
    return () => { clearTimeout(timer); cancelAnimationFrame(frame); preview.disconnect(); };
  }, []);
  return <UiLocaleProvider initialLocale="en">
    <main className="flex h-[100dvh] flex-col">
      <IPhoneChatWorkspace viewKey="coach" opened={opened} sidebar={<Sidebar loading={loading} open={value => {
        setName(value); setOpened(n => n + 1);
      }}/>}>
        <Thread name={name}/>
      </IPhoneChatWorkspace>
      {result && <span className="sr-only">{result}</span>}
    </main>
  </UiLocaleProvider>;
}
