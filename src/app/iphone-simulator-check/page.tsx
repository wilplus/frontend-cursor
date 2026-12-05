"use client";

import { useEffect, useState } from "react";
import UiLocaleProvider from "@/components/ui/UiLocaleProvider";
import ChatComposer from "@/components/willab/chats/ChatComposer";
import { WorkspaceSidebar } from "@/components/willab/chats/ChatWorkspace";
import IPhoneInlineButton from "@/components/willab/chats/IPhoneInlineButton";
import ConversationControls from "./ConversationControls";

export default function SimulatorCheck() {
  const [showControls, setShowControls] = useState(false);
  const [photos, setPhotos] = useState(false);
  const [picked, setPicked] = useState(false);
  const [uploads, setUploads] = useState(0);
  const [draft, setDraft] = useState("");
  const [reviews, setReviews] = useState(0);
  const [fileTrace, setFileTrace] = useState("");
  useEffect(() => {
    type NativeCall = (plugin: string, method: string, options: unknown) => Promise<unknown>;
    const bridge = (window as unknown as { Capacitor?: { nativePromise?: NativeCall } }).Capacitor;
    const original = bridge?.nativePromise;
    if (!bridge || !original) return;
    const trace = (value: string) => setFileTrace(previous => (previous + " " + value).trim());
    const observe: NativeCall = (plugin, method, options) => {
      if (plugin !== "ChatSurface" || !["pickAttachment", "readAttachment", "releaseAttachment"].includes(method)) {
        return original.call(bridge, plugin, method, options);
      }
      trace(method);
      const result = original.call(bridge, plugin, method, options);
      void result.then(() => trace(method + " resolved"), () => trace(method + " rejected"));
      return result;
    };
    bridge.nativePromise = observe;
    return () => { if (bridge.nativePromise === observe) bridge.nativePromise = original; };
  }, []);
  const [native, setNative] = useState({ editor: false, inline: false });
  useEffect(() => {
    const read = () => {
      const editor = Boolean(document.querySelector('[data-native-present="editor"]'));
      const inline = Boolean(document.querySelector('[data-native-present="inline"]'));
      setNative(prev => prev.editor === editor && prev.inline === inline ? prev : { editor, inline });
    };
    const observer = new MutationObserver(read);
    observer.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["data-native-present"] });
    read();
    return () => observer.disconnect();
  }, []);
  if (showControls) return <ConversationControls />;
  return <UiLocaleProvider initialLocale="en">
    <WorkspaceSidebar.Provider value={{ iphone: true, scope: photos ? "simulator-media" : "simulator", needsSpace: false, show: () => {} }}>
      <main data-iphone-chat className="flex h-[100dvh] flex-col p-4">
        <h1>Local chat check</h1>
        <p>{native.editor ? "Native editor ready" : "Opening editor"}</p>
        <p>{native.inline ? "Native review ready" : "Opening review"}</p>
        <IPhoneInlineButton type="button" className="my-4 h-14 w-52" appearance="tinted" symbol="text.bubble"
          onClick={() => setReviews(n => n + 1)}>Open test review</IPhoneInlineButton>
        <p>{reviews === 1 ? "Review opened once" : "Review idle"}</p>
        <p>{picked ? "Attachment action selected" : "Attachment idle"}</p>
        <p>{uploads === 0 ? "No files sent" : uploads === 1 ? "One file reached the conversation" : "Repeated delivery"}</p>
        <button type="button" className="self-start py-2 underline" onClick={() => setShowControls(true)}>Open conversation controls</button>
        <button type="button" className="self-start py-2" onClick={() => setPhotos(true)}>Open media conversation</button>
        {photos && <p>Media conversation active</p>}
        {draft && <p>{"Draft stored: " + draft}</p>}
        {fileTrace && <p>{"File check: " + fileTrace}</p>}
        <div className="flex-1" />
        <ChatComposer key={String(photos)} phoneChat inputLabel="Fixture message" value={draft} onValue={setDraft} onSend={() => false} files={photos ? [
          { label: "Add a photo", scope: "simulator-media", accept: "image/*", sendFile: () => false },
          { label: "Send any file", scope: "simulator-media", sendFile: () => false },
        ] : [
          { label: "Upload presentation", scope: "simulator", accept: "application/pdf", sendFile: async file => {
            if (file.name !== "Chat-check.pdf" || file.size !== 378870) return false;
            const expected = await fetch("/papers/EBCP.pdf");
            if (!expected.ok) return false;
            const [actual, original] = await Promise.all([file.arrayBuffer(), expected.arrayBuffer()]);
            const source = new Uint8Array(original);
            if (actual.byteLength !== source.length || !new Uint8Array(actual).every((value, index) => value === source[index])) return false;
            setUploads(n => n + 1);
            return true;
          } },
          { label: "Open attachment action", open: () => setPicked(true) },
        ]} />
      </main>
    </WorkspaceSidebar.Provider>
  </UiLocaleProvider>;
}
