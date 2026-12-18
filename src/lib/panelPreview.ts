/** Local sample of the tutor panel (N831).

    PANEL_PREVIEW=1 npm run dev

Does nothing when NODE_ENV or VERCEL_ENV is production. */

export function panelPreviewOpen(): boolean {
  const asked =
    process.env.PANEL_PREVIEW === "1" ||
    process.env.NEXT_PUBLIC_PANEL_PREVIEW === "1";
  if (!asked) return false;
  if (process.env.NODE_ENV === "production") return false;
  if (process.env.VERCEL_ENV === "production") return false;
  return true;
}
