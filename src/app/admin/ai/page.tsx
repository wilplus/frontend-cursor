import { notFound, redirect } from "next/navigation";
import AiWorkbench, { type AiView } from "@/components/admin/ai/AiWorkbench";
import { isFounderEmail } from "@/lib/founder";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const uuid = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;

export default async function AdminAiPage({ searchParams }: { searchParams?: Record<string, string | string[] | undefined> }) {
  const supabase = createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?redirectTo=/admin/ai");
  if (!isFounderEmail(user.email)) notFound();

  const { tab, take, review, audit, reviewTake } = searchParams ?? {};
  let initialView: AiView = { tab: "waiting" };
  if (tab === "chat" || tab === "library" || tab === "waiting" || tab === "evals" || tab === "experiments") {
    const reference = typeof take === "string" && typeof review === "string" && uuid.test(take) && uuid.test(review)
      ? { takeId: take, reviewId: review } : undefined;
    initialView = { tab, reference, audit: tab === "library" && audit === "katie",
      reviewTake: tab === "chat" && typeof reviewTake === "string" && uuid.test(reviewTake) ? reviewTake : undefined };
  }
  return <AiWorkbench initialView={initialView} />;
}
