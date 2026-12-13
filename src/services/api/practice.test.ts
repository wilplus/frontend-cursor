/*
STORY    As a speaker I can practice my moment or a phrase from the same chat.
OUTCOME  O1  A moment remains one row, and I receive only speaker fields in playback order.
         O2  Each attempt identifies the last instruction and the selected phrase if any.
PROVES   O1 -> "keeps the original and orders overlapping phrases by their own boundaries"
         O2 -> "binds each recording to the last turn and optional phrase"
*/
import { expect, it, vi } from "vitest";
import { fetchPracticeMoments, practiseMoment, sendTry } from "./practice";

const fetch = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api/bffFetch", () => ({ bffFetch: fetch }));
const response = (body: object) => ({ kind: "response", ok: true, body });

it("keeps the original and orders overlapping phrases by their own boundaries", async () => {
  const first = { id: "one", startMs: 110, endMs: 250, words: "go", line: "Pause." };
  const last = { id: "two", startMs: 190, endMs: 350, words: "", line: "Wait." };
  const fragments = [{ ...last, cause: "private" }, { ...first, draft: "unused" }];
  fetch.mockResolvedValueOnce(response({ playback: { url: "recording" },
    moments: [{ id: "m", words: "go go", start_ms: 100, end_ms: 400, fragments }] }))
    .mockResolvedValueOnce(response({ moment_id: "m", turn: "t", line: first.line, fragments }));
  expect(await fetchPracticeMoments("take")).toEqual({ playbackUrl: "recording",
    moments: [{ id: "m", startMs: 100, endMs: 400, words: "go go" }] });
  expect(await practiseMoment("take", "m")).toEqual({ turn: "t", line: first.line, spans: [], fragments: [first, last] });
  expect(JSON.parse(fetch.mock.calls.at(-1)![1].body)).toEqual({ scope: "moment" });
  fetch.mockResolvedValueOnce(response({ moments: [
    { id: "m", words: "go go", start_ms: 100, end_ms: 400, fragments: [fragments[1]], fragmentOnly: true },
    { id: "n", words: "go", start_ms: 100, end_ms: 200, fragments, fragmentOnly: true },
  ] })).mockResolvedValueOnce(response({ moment_id: "m", turn: "new", line: first.line,
    fragmentOnly: true, fragments: [fragments[1]] }));
  const items = (await fetchPracticeMoments("take"))!.moments;
  expect(items[0].eligibleParts).toEqual([{ id: "one", startMs: 110, endMs: 250 }]);
  expect(items[1].listenOnly).toBe(true);
  expect((await practiseMoment("take", "m"))?.fragmentOnly).toBe(true);
});

it("binds each recording to the last turn and optional phrase", async () => {
  fetch.mockResolvedValue(response({ moment_id: "m", turn: "next", line: "Keep going.", score: 9 }));
  for (const fragment of [undefined, "two"]) {
    const reply = await sendTry("take", "m", new Blob(["clip"]), 1100, "last", fragment);
    const form: FormData = fetch.mock.calls.at(-1)![1].body;
    expect(form.get("turn")).toBe("last");
    expect(form.get("fragment")).toBe(fragment ?? null);
    expect(reply).toEqual({ turn: "next", line: "Keep going.", heard: "", focus: [] });
  }
});
