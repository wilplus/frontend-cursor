/*
STORY    A coach on a phone sends a video for one thing to fix, even when the connection drops on the way.
OUTCOME
  O1  The video goes in parts small enough for the website, in order, and nothing is missing.
  O2  A part that failed is sent again, so the coach does not start over.
  O3  When it cannot be sent, the video is not marked done, so no student gets half a video.
  O4  A video that is too long is refused before anything is sent.
PROVES   O1 -> sends every part in order
         O2 -> sends a part again when the network drops
         O3 -> never finishes a video with a part missing
         O4 -> refuses a video that is too long
WHY      Founder 2026-12-22: simple for the coach. One request to the website carries at most about 4.5 MB, and a phone video is far larger.
*/
import { beforeEach, describe, expect, it, vi } from "vitest";

type Reply = { kind: "network" } | { kind: "response"; ok: boolean; status: number; body: unknown };
const net = vi.hoisted(() => ({
  seen: [] as { path: string; body?: Blob }[],
  reply: (_path: string): unknown => null,
}));
vi.mock("@/lib/api/bffFetch", () => ({
  bffFetch: async (path: string, request: { body?: Blob }) => {
    net.seen.push({ path, body: request.body });
    return net.reply(path) as Reply;
  },
}));

import { MAX_PARTS, PART_BYTES, sendVideo } from "./practice";

const ok = { kind: "response", ok: true, status: 200, body: { id: "v1" } };
const video = new Blob([new Uint8Array(PART_BYTES * 2 + 5)]);
const noWait = async () => undefined;
const parts = () => net.seen.filter((one) => one.path.includes("/parts/"));
const finished = () => net.seen.some((one) => one.path.endsWith("/done"));

beforeEach(() => {
  net.seen = [];
  net.reply = () => ok;
});

describe("sending a coach's video", () => {
  it("sends every part in order", async () => {
    const progress: number[] = [];
    const result = await sendVideo("f1", video, (share) => progress.push(share), noWait);
    expect(result.ok).toBe(true);
    expect(parts().map((one) => one.path.split("/").pop())).toEqual(["0", "1", "2"]);
    expect(parts().map((one) => one.body?.size)).toEqual([PART_BYTES, PART_BYTES, 5]);
    expect(progress.at(-1)).toBe(1);
    expect(net.seen.at(-1)?.path).toBe("/api/v2/coach/videos/v1/done");
  });

  it("sends a part again when the network drops", async () => {
    let drops = 2;
    net.reply = (path) => (path.endsWith("/parts/1") && drops-- > 0 ? { kind: "network" } : ok);
    expect((await sendVideo("f1", video, () => undefined, noWait)).ok).toBe(true);
    expect(parts().map((one) => one.path.split("/").pop())).toEqual(["0", "1", "1", "1", "2"]);
  });

  it("never finishes a video with a part missing", async () => {
    net.reply = (path) => (path.endsWith("/parts/1") ? { kind: "network" } : ok);
    expect((await sendVideo("f1", video, () => undefined, noWait)).ok).toBe(false);
    expect(finished()).toBe(false);
  });

  it("refuses a video that is too long", async () => {
    const long = { size: PART_BYTES * MAX_PARTS + 1 } as Blob;
    expect(await sendVideo("f1", long, () => undefined, noWait)).toMatchObject({ ok: false, code: "TOO_LONG" });
    expect(net.seen).toEqual([]);
  });
});
