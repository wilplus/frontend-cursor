// @vitest-environment jsdom
/*
STORY    I want to ask Artur to review this Take privately.
OUTCOME  I see the selected Take before I confirm the handoff.
PROVES   "sends only the confirmed Take to Artur"
WHY      N688, offer and confirmation in the same chat.
*/
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({
  readCoachReviewPreview: vi.fn(), sendCoachReview: vi.fn(),
}));
vi.mock("@/services/api/humanCoach", async (load) => ({
  ...await load<typeof import("@/services/api/humanCoach")>(), ...api,
}));
vi.mock("../LoungeThreadContext", () => ({ useLoungeThreadMaybe: () => null }));

import HumanCoachHandoff from "./HumanCoachHandoff";
import { humanCoachOffer } from "@/services/api/humanCoach";

it("sends only the confirmed Take to Artur", async () => {
  api.readCoachReviewPreview.mockResolvedValue({
    project_title: "Pitch to partners", take_index: 4, duration_seconds: 168, sent: false,
  });
  api.sendCoachReview.mockResolvedValue({ email_sent_at: "2026-11-24T11:00:00Z" });

  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.body.appendChild(document.createElement("div"));
  const root = createRoot(host);
  const click = async (label: string) => {
    const button = [...host.querySelectorAll("button")].find((candidate) => candidate.textContent?.trim() === label);
    expect(button).toBeDefined();
    await act(async () => button!.click());
  };
  try {
    await act(async () => root.render(createElement(HumanCoachHandoff, {
      offer: humanCoachOffer({ project_id: "project-4", take_session_id: "take-4", book: true, send: true })!, insideProject: true,
    })));
    expect(host.textContent).not.toContain("Book a call");
    expect(humanCoachOffer({ book: true })).toBeNull();
    await click("Send Take to Artur");
    expect(host.textContent).toContain("Pitch to partners · Take 4");
    for (const label of ["Full recording", "Ideal Text", "Feedback walk"]) expect(host.textContent).toContain(label);
    expect(api.sendCoachReview).not.toHaveBeenCalled();
    await click("Send Take");
    expect(api.sendCoachReview).toHaveBeenCalledWith("project-4", "take-4", "");
    expect(host.querySelector("dialog")).toBeNull();
  } finally {
    await act(async () => root.unmount());
    host.remove();
  }
});
