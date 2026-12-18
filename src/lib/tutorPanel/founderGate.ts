import { notFound, redirect } from "next/navigation";
import { panelPreviewOpen } from "@/lib/panelPreview";
import { isFounderEmail } from "@/lib/founder";
import { createServerSupabaseClient } from "@/lib/supabase/server";

/** Preview skips the gate. Otherwise today's founder check stays. */
export async function requirePanelViewer(): Promise<void> {
  if (panelPreviewOpen()) return;
  const supabase = createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?redirectTo=/admin");
  if (!isFounderEmail(user.email)) notFound();
}
