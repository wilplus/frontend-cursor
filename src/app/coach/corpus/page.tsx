import { redirect } from "next/navigation";

/**
 * /coach/corpus — the training corpus left the coach's side (backend N416).
 * The admin pages are gone too (N778): an old link lands on the CEO panel.
 */
export const dynamic = "force-dynamic";

export default function CoachCorpusPage() {
  redirect("/admin/ceo");
}
