import { redirect } from "next/navigation";
import { panelPreviewOpen } from "@/lib/panelPreview";
import { isFounderEmail } from "@/lib/founder";
import { createServerSupabaseClient } from "@/lib/supabase/server";

/** Preview skips the gate. A signed-in tutor may open the panel (N827 step 2).
 *  The founder flag is only for Users, Rings and Project deletions. */
export async function requirePanelViewer(): Promise<{ founder: boolean }> {
  if (panelPreviewOpen()) return { founder: true };
  const supabase = createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?redirectTo=/admin");
  return { founder: isFounderEmail(user.email) };
}
