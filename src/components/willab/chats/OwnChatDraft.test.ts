// @vitest-environment jsdom
/*
STORY    An unsent first edit belongs to one chat.
OUTCOME  O1  New chat protects the current draft while the first write is waiting.
PROVES   O1 -> protects the first unsent edit while the write is pending, including after clearing the field
*/
import { expect, it, vi } from "vitest";
import { bffFetch } from "@/lib/api/bffFetch";
import { protectedDrafts, startOwnChatDraft } from "./OwnChatDraft";

vi.mock("@/lib/api/bffFetch", () => ({ bffFetch: vi.fn() }));

it("protects the first unsent edit while the write is pending, including after clearing the field", async () => {
  let finish!: () => void;
  vi.mocked(bffFetch).mockImplementation(() => new Promise(resolve => {
    finish = () => resolve({ kind: "response", ok: true, status: 200, body: {} });
  }));
  startOwnChatDraft("owner", "draft");
  startOwnChatDraft("owner", "draft");
  expect(bffFetch).toHaveBeenCalledTimes(1);
  expect(protectedDrafts("owner")).toEqual(["draft"]);
  expect(protectedDrafts("another")).toEqual([]);
  finish();
  await Promise.resolve();
  expect(protectedDrafts("owner")).toEqual([]);
});
