"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { Globe2, Search, Settings, UserRound } from "lucide-react";
import { uiText } from "@/lib/uiLocale";
import { useUiLocale } from "@/components/ui/UiLocaleProvider";
import { useChatSurface } from "@/lib/phone/chatSurface";
import { projectIdOf } from "@/lib/willab/projectChat";
import { fetchLoungeHistory, type LoungeMessage } from "@/services/api/loungeMessages";
import { peekChatMessages } from "@/services/api/chats";
import { SectionLoadingState } from "../LoadingState";
import { chatOfRow, ownChatOfRow, placeOf } from "./loungePlace";
import { PHONE_CHAT_COPY } from "./iPhoneChatCopy";
import type { MessageHit } from "./IPhoneSearchTarget";

type Row = { id: string; title: string; person: boolean; arc?: string; section?: string };
function rowsFrom(list: HTMLElement | null): Row[] {
  return Array.from(list?.querySelectorAll<HTMLButtonElement>("[data-chat-row]") ?? [])
    .filter(button => !button.disabled)
    .map(button => {
      const row = button.closest<HTMLElement>("[data-home-row]")?.dataset;
      return { id: button.dataset.chatRow!, title: button.title, arc: row?.chatArc, section: row?.chatSection, person: row?.chatPerson !== undefined };
    });
}
function ownHit(message: LoungeMessage, rows: Row[]): MessageHit | null {
  if (!message.body.trim() || !["text", "joke", "cadence"].includes(message.kind)) return null;
  const chat = chatOfRow(message) ?? ownChatOfRow(message);
  const arc = projectIdOf(message);
  const row = chat ? rows.find(r => r.id === chat) : arc ? rows.find(r => r.arc === arc) :
    rows.find(r => r.section === (placeOf(message) ?? "speaking"));
  return row ? { id: message.client_id, chat: row.id, text: message.body, lounge: true } : null;
}

function SearchFace({ list, id }: { list: RefObject<HTMLDivElement | null>; id: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const source = Array.from(list.current?.querySelectorAll<HTMLButtonElement>("[data-chat-row]") ?? []).find(el => el.dataset.chatRow === id)?.firstElementChild;
    const slot = ref.current;
    if (!source || !slot) return;
    const draw = () => {
      const face = source.cloneNode(true) as Element;
      slot.replaceChildren(face);
      const canvas = source.querySelector("canvas");
      if (canvas?.width && canvas.height) face.querySelector("canvas")?.getContext("2d")?.drawImage(canvas, 0, 0);
    };
    draw();
    const observer = new MutationObserver(draw);
    observer.observe(source, { childList: true, subtree: true, attributes: true });
    return () => observer.disconnect();
  }, [id, list]);
  return <span aria-hidden className="relative flex size-6 shrink-0" ref={ref}/>;
}

function useMessageIndex(rows: Row[], searching: boolean, attempt: number) {
  const [hits, setHits] = useState<MessageHit[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("ready");
  useEffect(() => {
    let live = true;
    setHits([]);
    if (!searching || !rows.length) { setStatus("ready"); return; }
    setStatus("loading");
    const add = (batch: MessageHit[]) => {
      if (live && batch.length) setHits(old => [...old, ...batch]);
    };
    async function read() {
      let failed = false;
      let before: string | undefined;
      const cursors = new Set<string>();
      do {
        const page = await fetchLoungeHistory({ before, limit: 100, passive: true });
        if (!live) return;
        failed ||= Boolean(page.failed);
        add(page.messages.map(message => ownHit(message, rows)).filter((hit): hit is MessageHit => hit !== null));
        before = page.has_more ? page.oldest_cursor ?? undefined : undefined;
        if (!before || cursors.has(before)) break;
        cursors.add(before);
      } while (live);
      for (const row of rows.filter(row => row.person)) {
        if (!live) return;
        const messages = await peekChatMessages(row.id);
        if (!live) return;
        failed ||= messages === null;
        add((messages ?? []).flatMap(m => {
          const text = m.kind === "text" ? m.body : m.words;
          return text ? [{ id: m.id, chat: row.id, text }] : [];
        }));
      }
      if (live) setStatus(failed ? "error" : "ready");
    }
    const timer = window.setTimeout(() => { void read().catch(() => { if (live) setStatus("error"); }); }, 200);
    return () => { live = false; window.clearTimeout(timer); };
  }, [attempt, rows, searching]);
  return { hits, status };
}

export default function IPhoneChatSearch({ list, onOpen, onSettings }: {
  list: RefObject<HTMLDivElement | null>; onOpen: (id: string, hit?: MessageHit) => void; onSettings: () => void;
}) {
  const locale = useUiLocale();
  const copy = PHONE_CHAT_COPY[locale];
  const [query, setQuery] = useState("");
  const searchField = useRef<HTMLLabelElement>(null);
  const edit = useRef(0);
  useChatSurface(searchField, "search", true, () => ({ text: query, revision: edit.current, placeholder: copy.search }), event => {
    if (event.action === "change" && event.revision !== undefined && event.revision >= edit.current) {
      edit.current = event.revision;
      setQuery(event.value ?? "");
    }
  });
  const [rows, setRows] = useState<Row[]>([]);
  const [attempt, setAttempt] = useState(0);
  const word = query.trim().toLocaleLowerCase(locale);
  const { hits, status } = useMessageIndex(rows, Boolean(word), attempt);
  useEffect(() => {
    const nav = list.current;
    if (!nav) return;
    const sync = () => {
      const next = rowsFrom(nav);
      setRows(old => JSON.stringify(old) === JSON.stringify(next) ? old : next);
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(nav, { subtree: true, childList: true, attributes: true });
    return () => observer.disconnect();
  }, [list]);
  const matches = (value: string) => value.toLocaleLowerCase(locale).includes(word);
  const chats = rows.filter(row => matches(row.title));
  const messages = word ? hits.filter(hit => matches(hit.text)) : [];
  const settings = [[copy.settings, Settings], [copy.profile, UserRound], [copy.language, Globe2]] as const;
  const choices = settings.filter(([label]) => matches(label));
  return <>
    <h1>{copy.search}</h1>
    <label ref={searchField} className="mb-3 flex min-h-11 shrink-0 items-center gap-2 rounded-xl bg-muted px-3">
      <Search size={18}/><input type="search" value={query} onChange={e => setQuery(e.target.value)}
        aria-label={copy.search} placeholder={copy.search} className="min-w-0 flex-1 bg-transparent text-base outline-none"/>
    </label>
    {chats.length > 0 && <><h2 className="iphone-search-group">{copy.chats}</h2>{chats.map(row =>
      <button type="button" className="flex min-h-12 shrink-0 items-center gap-3 text-left" key={row.id} onClick={() => onOpen(row.id)}>
        <SearchFace list={list} id={row.id}/>{row.title}</button>)}</>}
    {messages.length > 0 && <><h2 className="iphone-search-group">{copy.messages}</h2>{messages.map(hit =>
      <button type="button" className="iphone-hit" key={hit.chat + "/" + hit.id} onClick={() => onOpen(hit.chat, hit)}>
        <span className="text-xs text-muted-foreground">{rows.find(r => r.id === hit.chat)?.title}</span>
        <span className="line-clamp-2">{hit.text}</span>
      </button>)}</>}
    {choices.length > 0 && <><h2 className="iphone-search-group">{copy.settings}</h2>{choices.map(([label, Icon]) =>
      <button type="button" className="flex min-h-12 items-center gap-3" key={label} onClick={onSettings}><Icon size={18}/>{label}</button>)}</>}
    {status === "loading" && <SectionLoadingState/>}
    {status === "error" && <button type="button" className="iphone-hit" onClick={() => setAttempt(n => n + 1)}>{uiText(locale, "tryAgain")}</button>}
    {status === "ready" && !chats.length && !messages.length && !choices.length && <p role="status">{copy.empty}</p>}
  </>;
}
