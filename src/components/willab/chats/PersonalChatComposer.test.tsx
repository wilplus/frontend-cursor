// @vitest-environment jsdom
/*
STORY    A speaker can keep a private principle from the chat attachment menu.
OUTCOME
  O1  A speaker can cancel, retry or save a principle without sending the ordinary chat draft.
  O2  Accounts without the Principles feature see their usual attachments.
PROVES   O1 -> saves the principle once and restores the ordinary draft
         O2 -> leaves the menu alone for accounts without Principles
*/
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import ChatComposer from "./ChatComposer";

const gate = vi.hoisted(() => ({ enabled: true, save: vi.fn() }));
vi.mock("@/lib/life/useLifeState", () => ({ useLifeState: () => ({
  state: gate.enabled ? { menu: [{ key: "principles" }], setup: { complete: true },
    consent: { requiredVersion: "1", acceptedVersion: "1" } } : null,
}) }));
vi.mock("@/services/api/life", () => ({ createPersonalPrinciple: gate.save }));
vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
const host = document.createElement("div");
let root: ReturnType<typeof createRoot>;
const press = (label: string) => act(async () => {
  const control = [...host.querySelectorAll("button")].find(b => !b.closest("[hidden]") && (b.textContent === label || b.getAttribute("aria-label") === label));
  expect(control).toBeDefined();
  control!.click();
});
function type(words: string) {
  const field = [...host.querySelectorAll("textarea")].find(el => !el.closest("[hidden]"))!;
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!.call(field, words);
    field.dispatchEvent(new Event("input", { bubbles: true }));
  });
}
async function mount() {
  document.body.appendChild(host);
  root = createRoot(host);
  await act(async () => root.render(<ChatComposer personal initialValue="ordinary draft" onSend={vi.fn()} files={[{ label: "Upload presentation", open: vi.fn() }]} />));
  await press("Add files");
}
afterEach(() => { act(() => root.unmount()); host.remove(); gate.enabled = true; gate.save.mockReset(); });

it("saves the principle once and restores the ordinary draft", async () => {
  await mount();
  await press("Add a principle");
  type("Cancelled");
  await press("Cancel");
  expect(gate.save).not.toHaveBeenCalled();
  await press("Add files");
  await press("Add a principle");
  type("Speak plainly");
  gate.save.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(undefined);
  await press("Save");
  expect(host.querySelector("[role=alert]")).not.toBeNull();
  await press("Save");
  expect(gate.save.mock.calls).toEqual([["Speak plainly"], ["Speak plainly"]]);
  expect(host.querySelectorAll("textarea")).toHaveLength(1);
  expect(host.querySelector("textarea")!.value).toBe("ordinary draft");
});
it("leaves the menu alone for accounts without Principles", async () => {
  gate.enabled = false;
  await mount();
  expect(host.textContent).toContain("Upload presentation");
  expect(host.textContent).not.toContain("Add a principle");
});
