import { notFound, redirect } from "next/navigation";
import AiReviewQueue from "@/components/admin/ai/AiReviewQueue";
import { isFounderEmail } from "@/lib/founder";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

// The AI page opens on the recordings (founder 2026-12-10). A moment opens
// a blind listen, fragment review, then a cause and intervention per fragment. Waiting Room,
// Library, Experiments, Evals and Chat stay gone.
export default async function AdminAiPage() {
  const supabase = createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?redirectTo=/admin/ai");
  if (!isFounderEmail(user.email)) notFound();

  return <AiReviewQueue />;
}
