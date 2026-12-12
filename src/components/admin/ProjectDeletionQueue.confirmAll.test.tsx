// @vitest-environment jsdom
/*
STORY    As an operator, I want Confirm all to ask once, then confirm each
         pending row, so that a queue is confirmed through the same endpoint
         without a slip.
OUTCOME
  O1  Backing out of Confirm all sends nothing.
  O2  Confirm all asks once, then confirms each pending row.
PROVES   O1 -> "sends nothing when the operator backs out of confirm all"
         O2 -> "confirm all asks once, then confirms each pending row"
*/
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ProjectDeletionQueue } from "./ProjectDeletionQueue";

const PENDING = {
  request_id: "11111111-1111-4111-8111-111111111111",
  project_id: "22222222-2222-4222-8222-222222222222",
  project_name: "Board pitch",
  state: "pending",
  requested_at: "2026-09-26T10:00:00Z",
  due_at: "2026-10-03T10:00:00Z",
  confirmed_at: null,
  acquisition_principal_id: "p1",
};
const SECOND = {
  ...PENDING,
  request_id: "33333333-3333-4333-8333-333333333333",
  project_id: "44444444-4444-4444-8444-444444444444",
  project_name: "Keynote",
};
const ALREADY = {
  ...PENDING,
  request_id: "55555555-5555-4555-8555-555555555555",
  project_name: "Done already",
  state: "confirmed",
};

let container: HTMLDivElement;
let root: Root;
const fetchMock = vi.fn();

function reply(status: number, body: unknown) {
  return Promise.resolve(
    new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    })
  );
}

beforeEach(() => {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const flush = () =>
  act(async () => {
    for (let i = 0; i < 5; i += 1) await Promise.resolve();
  });

const confirmAllButton = () =>
  Array.from(container.querySelectorAll("button")).find(
    (b) => b.textContent?.trim() === "Confirm all"
  );

async function render(rows: unknown[]) {
  fetchMock.mockReturnValueOnce(reply(200, { requests: rows }));
  act(() => root.render(createElement(ProjectDeletionQueue)));
  await flush();
}

describe("confirm all", () => {
  it("sends nothing when the operator backs out of confirm all", async () => {
    const ask = vi.spyOn(window, "confirm").mockReturnValue(false);
    await render([PENDING, SECOND]);
    await act(async () => confirmAllButton()?.click());
    await flush();
    expect(ask).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("confirm all asks once, then confirms each pending row", async () => {
    const ask = vi.spyOn(window, "confirm").mockReturnValue(true);
    fetchMock
      .mockReturnValueOnce(reply(200, { requests: [PENDING, ALREADY, SECOND] }))
      .mockReturnValueOnce(reply(200, { purge_request_id: "purge-1" }))
      .mockReturnValueOnce(reply(200, { purge_request_id: "purge-2" }));
    act(() => root.render(createElement(ProjectDeletionQueue)));
    await flush();
    await act(async () => confirmAllButton()?.click());
    await flush();
    expect(ask).toHaveBeenCalledTimes(1);
    expect(String(ask.mock.calls[0][0])).toContain("Confirm 2 deletions?");
    const posts = fetchMock.mock.calls.filter((call) => call[1]?.method === "POST");
    expect(posts.map((call) => call[0])).toEqual([
      `/api/v2/admin/project-deletions/${PENDING.request_id}/confirm`,
      `/api/v2/admin/project-deletions/${SECOND.request_id}/confirm`,
    ]);
    expect(container.textContent).toContain("purge purge-1");
    expect(container.textContent).toContain("purge purge-2");
    expect(confirmAllButton()).toBeUndefined();
  });
});
