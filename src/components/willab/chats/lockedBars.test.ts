/*
STORY    Every chat wears the same top bar and the same bottom bar.
OUTCOME
  O1  The locked bar is the content rail, 60px, with the chat's own
      composer.
PROVES   O1 -> "the chat uses the locked top bar and the locked composer"
*/
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(path, "utf8");

describe("the locked bars", () => {
  it("the chat uses the locked top bar and the locked composer", () => {
    const top = read("src/components/willab/chats/TopBar.tsx");
    const header = read("src/components/willab/PageHeader.tsx");
    const bar = read("src/components/willab/chats/ChatComposer.tsx");
    const thread = read("src/components/willab/chats/ChatThread.tsx");
    expect(top).toContain("PageHeader");
    expect(top).toContain("h-[60px]");
    expect(header).toContain("WILLAB_CONTENT_RAIL");
    expect(header).toContain("w-screen");
    expect(bar).toContain("data-chat-composer");
    expect(thread).toContain("<ChatComposer");
  });
});
