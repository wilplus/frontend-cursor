import { notFound, redirect } from "next/navigation";
import AiMomentReview from "@/components/admin/ai/AiMomentReview";
import { isFounderEmail } from "@/lib/founder";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

// The AI page is the three review screens (founder 2026-12-10). The title
// is gone. Waiting Room, Library, Experiments, Evals and Chat stay gone.
export default async function AdminAiPage() {
  const supabase = createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?redirectTo=/admin/ai");
  if (!isFounderEmail(user.email)) notFound();

  return <AiMomentReview />;
}
