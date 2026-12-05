"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { Globe2, Search, Settings, UserRound } from "lucide-react";
import { uiText } from "@/lib/uiLocale";
import { useUiLocale } from "@/components/ui/UiLocaleProvider";
import { useChatSurface } from "@/lib/phone/chatSurface";
import { searchChatMessages } from "@/services/api/chatMessageSearch";
import { SectionLoadingState } from "../LoadingState";
import { PHONE_CHAT_COPY } from "./iPhoneChatCopy";
import type { MessageHit } from "./IPhoneSearchTarget";

type Row = { id: string; title: string };
function rowsFrom(list: HTMLElement | null): Row[] {
  return Array.from(list?.querySelectorAll<HTMLButtonElement>("[data-chat-row]") ?? [])
    .filter(button => !button.disabled)
    .map(button => ({ id: button.dataset.chatRow!, title: button.title }));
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

function MessageResults({ query, rows, hasLocal, onOpen }: {
  query: string; rows: Row[]; hasLocal: boolean; onOpen: (id: string, hit: MessageHit) => void;
}) {
  const locale = useUiLocale();
  const copy = PHONE_CHAT_COPY[locale];
  const [hits, setHits] = useState<MessageHit[]>([]);
  const [request, setRequest] = useState<{ cursor: string | null }>({ cursor: null });
  const [next, setNext] = useState<string | null>(null);
  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");
  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      void searchChatMessages(query, request.cursor).then(page => {
        if (!active) return;
        setHits(previous => [...previous, ...page.hits]);
        setNext(page.next_cursor);
        setStatus("ready");
      }).catch(() => { if (active) setStatus("error"); });
    }, request.cursor ? 0 : 200);
    return () => { active = false; window.clearTimeout(timer); };
  }, [query, request]);
  const titles = new Map(rows.map(row => [row.id, row.title]));
  const shown = hits.filter(hit => titles.has(hit.chat));
  const read = (cursor: string | null) => { setStatus("loading"); setRequest({ cursor }); };
  return <>
    {shown.length > 0 && <><h2 className="iphone-search-group">{copy.messages}</h2>{shown.map(hit =>
      <button type="button" className="iphone-hit" key={hit.chat + "/" + hit.id} onClick={() => onOpen(hit.chat, hit)}>
        <span className="text-xs text-muted-foreground">{titles.get(hit.chat)}</span>
        <span className="line-clamp-2">{hit.text}</span>
      </button>)}</>}
    {status === "loading" && <SectionLoadingState/>}
    {status === "error" && <button type="button" className="iphone-hit" onClick={() => read(request.cursor)}>{uiText(locale, "tryAgain")}</button>}
    {status === "ready" && next && <button type="button" className="iphone-hit" onClick={() => read(next)}>
      {locale === "pl" ? "Wczytaj wcześniejsze wiadomości" : "Load earlier messages"}
    </button>}
    {status === "ready" && !next && !shown.length && !hasLocal && <p role="status">{copy.empty}</p>}
  </>;
}

export default function IPhoneChatSearch({ list, onOpen, onSettings }: {
  list: RefObject<HTMLDivElement | null>; onOpen: (id: string, hit?: MessageHit) => void; onSettings: (language: boolean) => void;
}) {
  const locale = useUiLocale();
  const copy = PHONE_CHAT_COPY[locale];
  const [query, setQuery] = useState("");
  const searchField = useRef<HTMLLabelElement>(null);
  const edit = useRef(0);
  useChatSurface(searchField, "search", true, () => ({ text: query, revision: edit.current, placeholder: copy.search }), event => {
    if (event.action === "change" && event.revision !== undefined && event.revision >= edit.current) {
      edit.current = event.revision;
      setQuery(Array.from(event.value ?? "").slice(0, 200).join(""));
    }
  });
  const [rows, setRows] = useState<Row[]>([]);
  const word = query.trim().toLocaleLowerCase(locale);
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
  const settings = [[copy.settings, Settings], [copy.profile, UserRound], [copy.language, Globe2]] as const;
  const choices = settings.filter(([label]) => matches(label));
  return <>
    <h1>{copy.search}</h1>
    <label ref={searchField} className="mb-3 flex min-h-11 shrink-0 items-center gap-2 rounded-xl bg-muted px-3">
      <Search size={18}/><input type="search" value={query} onChange={e => setQuery(e.target.value)}
        maxLength={200} aria-label={copy.search} placeholder={copy.search} className="min-w-0 flex-1 bg-transparent text-base outline-none"/>
    </label>
    {chats.length > 0 && <><h2 className="iphone-search-group">{copy.chats}</h2>{chats.map(row =>
      <button type="button" className="flex min-h-12 shrink-0 items-center gap-3 text-left" key={row.id} onClick={() => onOpen(row.id)}>
        <SearchFace list={list} id={row.id}/>{row.title}</button>)}</>}
    {choices.length > 0 && <><h2 className="iphone-search-group">{copy.settings}</h2>{choices.map(([label, Icon]) =>
      <button type="button" className="flex min-h-12 items-center gap-3" key={label} onClick={() => onSettings(label === copy.language)}><Icon size={18}/>{label}</button>)}</>}
    {word && <MessageResults key={word} query={word} rows={rows} hasLocal={Boolean(chats.length || choices.length)} onOpen={onOpen}/>}
  </>;
}
