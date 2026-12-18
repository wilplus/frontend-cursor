/** Local sample of the tutor panel (N830). One command, no backend.

    PANEL_PREVIEW=1 npm run dev

Refuses to open in a production build or on Vercel, so the draft words
never become the live panel by the flag being left on. */

export function panelPreviewOpen(): boolean {
  const asked =
    process.env.PANEL_PREVIEW === "1" ||
    process.env.NEXT_PUBLIC_PANEL_PREVIEW === "1";
  if (!asked) return false;
  if (process.env.NODE_ENV === "production") return false;
  if (process.env.VERCEL) return false;
  return true;
}
