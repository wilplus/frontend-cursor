import { panelPreviewOpen } from "@/lib/panelPreview";
import type { Sample } from "./sample";

/** Sample data is imported only when the preview flag is on. */
export async function loadSample(): Promise<Sample | null> {
  if (!panelPreviewOpen()) return null;
  const mod = await import("./sample");
  return mod.SAMPLE;
}
