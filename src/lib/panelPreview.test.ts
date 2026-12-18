/*
GUARD    The tutor-panel preview opens only for a local dev command.
CATCHES  PANEL_PREVIEW left on in production, or on Vercel.
IF REMOVED  A production build could show the draft panel.
PROVES   off / production / Vercel -> "stays shut outside a local preview"
WHY      N830. The founder sees the draft locally before any word ships.
*/

import { afterEach, describe, expect, it } from "vitest";
import { panelPreviewOpen } from "./panelPreview";

const KEYS = ["PANEL_PREVIEW", "NODE_ENV", "VERCEL"] as const;

afterEach(() => {
  for (const key of KEYS) delete process.env[key];
});

describe("the tutor panel preview", () => {
  it("stays shut outside a local preview", () => {
    expect(panelPreviewOpen()).toBe(false);

    process.env.PANEL_PREVIEW = "1";
    process.env.NODE_ENV = "development";
    expect(panelPreviewOpen()).toBe(true);

    process.env.NODE_ENV = "production";
    expect(panelPreviewOpen()).toBe(false);

    process.env.NODE_ENV = "development";
    process.env.VERCEL = "1";
    expect(panelPreviewOpen()).toBe(false);
  });
});
