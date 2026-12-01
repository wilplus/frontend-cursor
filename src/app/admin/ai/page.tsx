import { notFound, redirect } from "next/navigation";
import AiWorkbench from "@/components/admin/ai/AiWorkbench";
import { isFounderEmail } from "@/lib/founder";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminAiPage() {
  const supabase = createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?redirectTo=/admin/ai");
  if (!isFounderEmail(user.email)) notFound();

  return <AiWorkbench />;
}
