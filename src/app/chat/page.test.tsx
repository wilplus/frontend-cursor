/*
STORY    A signed-in student opens the chat and sees the chat frame.
OUTCOME  /chat renders the chat page client.
*/
import { describe, expect, it, vi } from "vitest";

vi.mock("./page.client", () => ({ default: () => null }));

import ChatPage from "./page";

describe("/chat", () => {
  it("opens the chat", () => {
    expect(ChatPage()).toBeTruthy();
  });
});
