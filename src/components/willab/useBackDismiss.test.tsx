// @vitest-environment jsdom
/*
STORY A speaker can open Settings from a conversation and go back to it.
OUTCOME Opening Settings stays open, including from a chat with more than one view open.
PROVES Back cleanup stays within the overlay history of the current route.
WHY Closing a chat view during navigation should leave the destination in view.
*/
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { useBackDismiss } from "./useBackDismiss";

function ChatView() {
  useBackDismiss(() => undefined);
  return null;
}

it("rewinds stacked entries only once when both views close together", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const root = createRoot(document.createElement("div"));
  const go = vi.spyOn(window.history, "go").mockImplementation(() => undefined);
  try {
    window.history.replaceState({}, "", "/chat");
    await act(async () => root.render(<><ChatView /><ChatView /></>));
    await act(async () => root.render(null));

    expect(go).toHaveBeenCalledExactlyOnceWith(-2);
  } finally {
    await act(async () => root.unmount());
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
});

it("leaves Settings open when stacked chat views unmount during navigation", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const root = createRoot(document.createElement("div"));
  const go = vi.spyOn(window.history, "go").mockImplementation(() => undefined);
  try {
    window.history.replaceState({}, "", "/chat");
    await act(async () => root.render(<><ChatView /><ChatView /></>));

    await act(async () => {
      window.history.pushState({}, "", "/account/data-consent");
      root.render(<h1>Settings</h1>);
    });

    expect(window.location.pathname).toBe("/account/data-consent");
    expect(go).not.toHaveBeenCalled();
  } finally {
    await act(async () => root.unmount());
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
});

it("balances the overlays in the current visit when they close in the chat", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const root = createRoot(document.createElement("div"));
  const go = vi.spyOn(window.history, "go").mockImplementation(() => undefined);
  try {
    window.history.replaceState({}, "", "/chat");
    await act(async () => root.render(<><ChatView /><ChatView /></>));
    await act(async () => {
      window.history.pushState({}, "", "/account/data-consent");
      root.render(null);
    });

    window.history.pushState({}, "", "/chat");
    await act(async () => root.render(<ChatView />));
    await act(async () => root.render(null));

    expect(go).toHaveBeenCalledTimes(1);
    expect(go).toHaveBeenCalledWith(-1);
  } finally {
    await act(async () => root.unmount());
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
});
