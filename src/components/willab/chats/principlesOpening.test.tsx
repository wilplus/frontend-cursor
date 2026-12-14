// @vitest-environment jsdom
/*
STORY    As a speaker I can keep using chat without seeing retired offers or private Principles messages.
OUTCOME
  O1  A retired conversation cannot replace Will's draft or leak into chat.
  O2  A past Principles message cannot re-create its list entry or become another chat preview.
  O3  A renamed chat still shows its own ordinary messages.
PROVES   O1 -> "keeps Will available without old reflection prompts"
         O2 -> "shows Speaking coach without a Principles entry or a leaked preview"
         O3 -> "keeps ordinary words in a renamed chat without leaking retired offers"
*/
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

vi.mock("@/lib/api/auth-client", () => ({ getAuthToken: vi.fn(async () => "t") }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/chat",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("../useUserId", () => ({ useUserId: () => "u1" }));
vi.mock("../useSignedIn", () => ({ useSignedIn: () => true }));
vi.mock("./hostsetup/hostWork", async (load) => ({
  ...(await load<object>()),
  useHostWork: () => ({ ring: true, lines: [], checkModel: null, ownChat: false, skipped: [], priceChanges: [], models: [] }),
}));

import Lounge from "../Lounge";
import ChatList from "./ChatList";
import { LoungeThreadProvider } from "../LoungeThreadContext";
import { setOpenOwnChat, setOpenPlace, type LoungePlace } from "./loungePlace";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let rows: unknown[] = [];
let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  rows = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) =>
      String(url).includes("lounge/messages")
        ? new Response(JSON.stringify({ messages: rows, has_more: false, oldest_cursor: null }), { status: 200, headers: { "content-type": "application/json" } })
        : new Response("{}", { status: 404, headers: { "content-type": "application/json" } }),
    ),
  );
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  setOpenOwnChat(null);
  setOpenPlace(null);
  vi.unstubAllGlobals();
});
const settle = () =>
  act(async () => {
    for (let i = 0; i < 30; i += 1) await new Promise((r) => setTimeout(r, 5));
  });
async function lounge(place: LoungePlace) {
  setOpenPlace(place);
  await act(async () =>
    root.render(
      <LoungeThreadProvider signedIn>
        <Lounge state={"lounge_idle" as never} onStart={() => {}} dispatch={() => {}} />
      </LoungeThreadProvider>,
    ),
  );
  await settle();
}
const field = () => host.querySelector("textarea")?.getAttribute("placeholder") ?? null;

const storedRows = [
  { place: "principles" }, { offer: "sunday_note" }, { offer: "life_goals" },
  { life_goals_open: true }, { offer: "life_goals_change" }, { offer: "life_goals_quarter" },
].map((metadata, i) => ({
  client_id: "old-" + i, role: "bot", kind: "text", body: "Private reflection " + i, metadata,
  place: metadata.place ?? "will", client_created_at: "2026-11-11T06:00:00.000Z",
}));

it("keeps Will available without old reflection prompts", async () => {
  rows = storedRows;
  await lounge("will");
  expect(host.textContent).not.toContain("Private reflection");
  expect(field()).toBe("Message Will");
  const calls = vi.mocked(fetch).mock.calls.map(([url]) => String(url));
  expect(calls.some(url => /\/api\/v2\/(life(?:-goals)?|notebook\/sunday|your-why|strengths)(?:\/|$)/.test(url))).toBe(false);
  expect(host.querySelector("[data-place-opening]")).toBeNull();
});

it("shows Speaking coach without a Principles entry or a leaked preview", async () => {
  rows = storedRows;
  await act(async () => root.render(
    <LoungeThreadProvider signedIn>
      <ChatList chats={[]} onOpenWill={() => {}} onOpenPlace={() => {}} onOpen={() => {}} />
    </LoungeThreadProvider>,
  ));
  await settle();
  expect(host.querySelector('[data-chat-row="speaking"]')).not.toBeNull();
  expect(host.querySelector('[data-chat-row="principles"]')).toBeNull();
  expect(host.textContent).not.toContain("Private reflection");
});

it("keeps ordinary words in a renamed chat without leaking retired offers", async () => {
  const prior = { place: "principles", own_chat_id: "kept", role: "user", kind: "text",
    client_created_at: "2026-11-11T06:00:00.000Z" };
  rows = [
    { ...prior, client_id: "one", body: "My actual question" },
    { ...prior, client_id: "two", body: "Old prompt", metadata: { offer: "life_goals" } },
    { ...prior, client_id: "three", own_chat_id: "other", body: "Separate chat" },
  ];
  setOpenOwnChat("kept");
  await lounge("will");
  expect(host.textContent).toContain("My actual question");
  expect(host.textContent).not.toContain("Old prompt");
  expect(host.textContent).not.toContain("Separate chat");
});
