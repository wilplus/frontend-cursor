// @vitest-environment jsdom
/*
STORY    A student records for their coach, gets one thing to fix with the coach's own video, tries again and hears the difference; the coach answers each one with a tap.
OUTCOME
  O1  The student sees the coach's prompt, records, hears it, and sends it for that prompt; then the page says it is with the coach.
  O2  A new student meets the consent screen before the microphone turns on.
  O3  A recording that does not send stays on the screen, ready to send again.
  O4  The student gets the one thing to fix with the coach's video, and records again under it.
  O5  After "better" the student hears before and after, then goes on to the next prompt.
  O6  The coach hears the take and picks one thing; it goes to that student. Nothing is picked or hinted at for the coach.
  O7  When the student has recorded again meanwhile, the coach is told and gets the new recording.
  O8  On a second try the coach hears before and after and says better or not yet.
  O9  While the student waits, the page looks for the answer without cutting off the recording they are playing.
  O10 Someone who is not a coach is told the page is for coaches.
PROVES   O1 -> records for the coach's prompt and sends it
         O2 -> asks for consent before the microphone
         O3 -> keeps a recording that did not send
         O4 -> shows the one thing to fix, with the coach's video
         O5 -> plays before and after, then the next prompt
         O6 -> sends the one thing the coach picked
         O7 -> gives the coach the newer recording
         O8 -> asks the coach better or not yet
         O9 -> keeps a playing recording while it looks for the answer
         O10 -> turns away someone who is not a coach
WHY      Founder 2026-12-22: "now we need an mvp that can be sold to the first clients".
*/
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Request = { method?: string; json?: unknown; body?: unknown };
const server = vi.hoisted(() => ({
  answer: (_path: string, _request: { method?: string; json?: unknown; body?: unknown }): unknown => null,
  seen: [] as { path: string; request: { method?: string; json?: unknown; body?: unknown } }[],
  consent: { kind: "authorized" } as Record<string, unknown>,
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push() {}, replace() {} }), usePathname: () => "/coach" }));
vi.mock("@/components/dashboard/DashboardHeader", () => ({ DashboardAccountMenu: () => null }));
vi.mock("@/components/willab/Phase1AcceptanceFlow", () => ({ default: () => <p>The consent screen</p> }));
vi.mock("@/services/api/processingAuthorization", () => ({ fetchAuthorization: async () => server.consent }));
vi.mock("@/lib/api/bffFetch", () => ({
  bffFetch: async (path: string, request: Request) => {
    server.seen.push({ path, request });
    const body = server.answer(path, request) as { status?: number } | null;
    const status = body?.status ?? 200;
    return { kind: "response", ok: status < 400, status, body };
  },
}));

import type { StudentView } from "@/services/api/practice";
import OneStudentPage from "./coach/OneStudentPage";
import StudentsPage from "./coach/StudentsPage";
import StudentPractice from "./StudentPractice";

const play = (id: string) => ({ id, url: `https://files.example/${id}`, created_at: "2026-12-22T10:00:00Z" });
const FIRST: StudentView = {
  role: "student", coach: { name: "Marta" }, step: "record", prompt: { id: "p1", text: "Say who you are." },
  take: null, before: null, fix: null,
};
const FIX = { id: "f1", title: "Too fast", video: "ready" as const, video_url: "https://files.example/video" };

let root: Root;
let host: HTMLElement;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  server.seen = [];
  server.answer = () => null;
  server.consent = { kind: "authorized" };
  vi.stubGlobal("navigator", { mediaDevices: { getUserMedia: async () => ({ getTracks: () => [{ stop() {} }] }) } });
  vi.stubGlobal("AudioContext", class {
    createMediaStreamSource() { return { connect() {} }; }
    createAnalyser() { return { fftSize: 512, getByteTimeDomainData() {} }; }
    close() { return Promise.resolve(); }
  });
  vi.stubGlobal("MediaRecorder", class {
    static isTypeSupported() { return true; }
    mimeType = "audio/webm";
    state = "inactive";
    stream = { getTracks: () => [{ stop() {} }] };
    ondataavailable: ((event: { data: Blob }) => void) | null = null;
    onstop: (() => void) | null = null;
    start() { this.state = "recording"; this.ondataavailable?.({ data: new Blob(["take"]) }); }
    stop() { this.state = "inactive"; this.onstop?.(); }
  });
  URL.createObjectURL = () => "blob:take";
  URL.revokeObjectURL = () => undefined;
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

const settle = () => act(async () => { await new Promise((resolve) => setTimeout(resolve, 5)); });

async function show(page: ReactNode) {
  await act(async () => { root.render(page); });
  await settle();
}

function find(name: string): HTMLElement {
  const all = [...host.querySelectorAll<HTMLElement>("button, a")];
  const found = all.find((one) => (one.getAttribute("aria-label") ?? one.textContent) === name);
  if (!found) throw new Error(`no "${name}" on: ${host.textContent}`);
  return found;
}

async function tap(name: string) {
  await act(async () => { find(name).click(); });
  await settle();
}

async function record() {
  await tap("Start recording");
  await tap("Stop recording");
}

const sent = (path: string) => server.seen.filter((one) => one.path === path);

describe("the student", () => {
  it("records for the coach's prompt and sends it", async () => {
    server.answer = () => ({ ...FIRST, step: "waiting", take: play("t1") });
    await show(<StudentPractice first={FIRST} />);
    expect(host.textContent).toContain("Say who you are.");
    await record();
    expect(find("You")).toBeTruthy();
    await tap("Send to Marta");
    const form = sent("/api/v2/practice/takes")[0].request.body as FormData;
    expect(form.get("prompt_id")).toBe("p1");
    expect(form.get("audio")).toBeTruthy();
    expect(host.textContent).toContain("Sent to Marta");
  });

  it("asks for consent before the microphone", async () => {
    server.consent = { kind: "acceptance_required", policy: { policyVersion: "1" }, code: "x" };
    await show(<StudentPractice first={FIRST} />);
    await tap("Start recording");
    expect(host.textContent).toContain("The consent screen");
    expect(find("Start recording")).toBeTruthy();
    expect(server.seen).toEqual([]);
  });

  it("keeps a recording that did not send", async () => {
    server.answer = () => ({ status: 500, code: "V2_ERROR" });
    await show(<StudentPractice first={FIRST} />);
    await record();
    await tap("Send to Marta");
    expect(host.textContent).toContain("It didn't send. Try again.");
    server.answer = () => ({ ...FIRST, step: "waiting", take: play("t1") });
    await tap("Send to Marta");
    expect(host.textContent).toContain("Sent to Marta");
  });

  it("shows the one thing to fix, with the coach's video", async () => {
    await show(<StudentPractice first={{ ...FIRST, step: "fix", take: play("t1"), fix: FIX }} />);
    expect(host.textContent).toContain("Too fast");
    expect(host.querySelector("video")?.getAttribute("src")).toBe(FIX.video_url);
    await record();
    expect(find("Send to Marta")).toBeTruthy();
  });

  it("plays before and after, then the next prompt", async () => {
    const next = { id: "p2", text: "Tell one story." };
    await show(<StudentPractice first={{ ...FIRST, step: "better", take: play("t2"), before: play("t1"), prompt: next }} />);
    expect(find("Before").querySelector("audio")?.getAttribute("src")).toContain("/t1");
    expect(find("After").querySelector("audio")?.getAttribute("src")).toContain("/t2");
    await tap("Next");
    expect(host.textContent).toContain("Tell one story.");
    expect(find("Start recording")).toBeTruthy();
  });
});

describe("while the student waits", () => {
  it("keeps a playing recording while it looks for the answer", async () => {
    const waiting: StudentView = { ...FIRST, step: "waiting", take: play("t1") };
    await show(<StudentPractice first={waiting} />);
    const source = () => find("You").querySelector("audio")?.getAttribute("src");
    const before = source();
    server.answer = () => ({ ...waiting, take: { ...play("t1"), url: "https://files.example/t1-new-link" } });
    await act(async () => { document.dispatchEvent(new Event("visibilitychange")); });
    await settle();
    expect(sent("/api/v2/practice")).toHaveLength(1);
    expect(source()).toBe(before);
    server.answer = () => ({ ...waiting, step: "fix", fix: FIX });
    await act(async () => { document.dispatchEvent(new Event("visibilitychange")); });
    await settle();
    expect(host.textContent).toContain("Too fast");
  });
});

describe("the coach", () => {
  const student = (waiting: unknown) => ({ id: "s1", name: "Ana", waiting, rounds: [] });
  const first = (take: string) => ({ take: play(take), prompt: "Say who you are.", before: null, fix: null });

  function serve(waiting: () => unknown, onAnswer: (path: string) => unknown = () => ({ student_id: "s1" })) {
    server.answer = (path) => {
      if (path.endsWith("/answer")) return onAnswer(path);
      if (path.endsWith("/fixes")) return { fixes: [FIX, { id: "f2", title: "No pauses", video: "none" }] };
      if (path.endsWith("/students/s1")) return student(waiting());
      return { open: true, name: "Marta", path: "/c/x", students: [] };
    };
  }

  it("sends the one thing the coach picked", async () => {
    serve(() => first("t1"));
    await show(<OneStudentPage id="s1" />);
    const choices = [...host.querySelectorAll("[role=radio]")];
    expect(choices.map((one) => one.getAttribute("aria-checked"))).toEqual(["false", "false", "false"]);
    expect((find("Send to Ana") as HTMLButtonElement).disabled).toBe(true);
    await tap("Too fast");
    await tap("Send to Ana");
    expect(sent("/api/v2/coach/takes/t1/answer")[0].request.json).toEqual({ answer: "fix", fix_id: "f1" });
    expect(host.textContent).toContain("Sent to Ana");
  });

  it("gives the coach the newer recording", async () => {
    let take = "t1";
    serve(() => first(take), () => { take = "t2"; return { status: 409, code: "TAKE_CHANGED" }; });
    await show(<OneStudentPage id="s1" />);
    await tap("Nothing, it sounds good");
    await tap("Send to Ana");
    expect(host.textContent).toContain("There is a newer recording.");
    expect(find("Listen").querySelector("audio")?.getAttribute("src")).toContain("/t2");
  });

  it("asks the coach better or not yet", async () => {
    serve(() => ({ ...first("t2"), before: play("t1"), fix: FIX }));
    await show(<OneStudentPage id="s1" />);
    expect(find("Before")).toBeTruthy();
    expect(find("Better")).toBeTruthy();
    await tap("Not yet");
    expect(sent("/api/v2/coach/takes/t2/answer")[0].request.json).toEqual({ answer: "not_yet", fix_id: undefined });
  });

  it("turns away someone who is not a coach", async () => {
    server.answer = () => ({ status: 403, code: "COACH_ONLY" });
    await show(<StudentsPage />);
    expect(host.textContent).toContain("This page is for coaches.");
  });
});
