/*
GUARD    The tutor-panel preview opens only outside production.
CATCHES  PANEL_PREVIEW left on when NODE_ENV or VERCEL_ENV is production.
IF REMOVED  A production build could show the sample panel.
PROVES   production -> "stays shut in production"
WHY      N831 Stage A.
*/

import { afterEach, describe, expect, it } from "vitest";
import { panelPreviewOpen } from "./panelPreview";

const env = process.env as Record<string, string | undefined>;

afterEach(() => {
  delete env.PANEL_PREVIEW;
  delete env.NEXT_PUBLIC_PANEL_PREVIEW;
  delete env.VERCEL_ENV;
  env.NODE_ENV = "test";
});

describe("the tutor panel preview", () => {
  it("stays shut in production", () => {
    env.PANEL_PREVIEW = "1";
    env.NODE_ENV = "development";
    expect(panelPreviewOpen()).toBe(true);

    env.NODE_ENV = "production";
    expect(panelPreviewOpen()).toBe(false);

    env.NODE_ENV = "development";
    env.VERCEL_ENV = "production";
    expect(panelPreviewOpen()).toBe(false);
  });
});
