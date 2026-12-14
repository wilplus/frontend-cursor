// @vitest-environment jsdom
/*
STORY    The notebook reads its state once when several parts of chat need it.
OUTCOME  O1  A fresh read follows any new notebook answer.
PROVES   O1 -> "the notebook's state is one request for everyone asking at once"
*/
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    auth: { getSession: async () => ({ data: { session: { access_token: "token", user: { id: "maria" } } } }) },
  }),
}));

import { answerNotebook, getNotebookState, readNotebookState } from "@/services/api/voiceNotebook";

const fetchMock = vi.fn();
const json = (body: unknown) =>
  new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } });
const requests = () =>
  fetchMock.mock.calls.map(([url, init]) => `${(init as RequestInit | undefined)?.method ?? "GET"} ${String(url).split("?")[0]}`);

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockImplementation((url: string) => {
    const path = String(url).split("?")[0];
    if (path === "/api/v2/notebook/state") return Promise.resolve(json({ enabled: true, consented: false }));
    return Promise.resolve(json({}));
  });
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the chat opens with its thread first", () => {
  it("the notebook's state is one request for everyone asking at once", async () => {
    const answers = await Promise.all([getNotebookState(), readNotebookState(), getNotebookState()]);
    expect(answers.every((a) => a?.enabled === true)).toBe(true);
    expect(requests()).toEqual(["GET /api/v2/notebook/state"]);

    // The answer is not kept: after a Yes, the next ask reads again.
    await answerNotebook("yes");
    await getNotebookState();
    expect(requests()).toEqual([
      "GET /api/v2/notebook/state",
      "POST /api/v2/notebook/consent",
      "GET /api/v2/notebook/state",
    ]);
  });
});
