// @vitest-environment jsdom
/*
STORY    As a tutor, I want the panel to open on Students, and to start at the first setup screen until setup is done.
OUTCOME
  O1  The Students screen shows a student and the one button.
  O2  An unfinished setup sends the tutor to step 1.
PROVES   O1 -> shows a student and Invite a student
         O2 -> sends an unfinished tutor to step 1
*/

import { createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { act } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SAMPLE } from "@/lib/tutorPanel/sample";
import { unfinishedSetupPath } from "@/lib/tutorPanel/setup";
import { StudentsScreen } from "@/components/admin/tutorPanel/StudentsScreen";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/admin",
}));

let root: Root | null = null;
let host: HTMLDivElement | null = null;

afterEach(() => {
  root?.unmount();
  host?.remove();
  root = null;
  host = null;
});

describe("the tutor panel", () => {
  it("shows a student and Invite a student", async () => {
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    await act(async () => {
      root?.render(createElement(StudentsScreen, { sample: SAMPLE }));
    });
    expect(host.textContent).toContain("Kuba");
    expect(host.textContent).toContain("Invite a student");
  });

  it("sends an unfinished tutor to step 1", () => {
    expect(unfinishedSetupPath(false)).toBe("/admin/setup/1");
    expect(unfinishedSetupPath(true)).toBeNull();
  });
});
