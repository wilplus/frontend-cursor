import { notFound, redirect } from "next/navigation";
import { isFounderEmail } from "@/lib/founder";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

// N778: the AI admin page keeps its shell and its title. Waiting Room,
// Library, Experiments, Evals and Chat are gone. No ?tab=.
export default async function AdminAiPage() {
  const supabase = createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?redirectTo=/admin/ai");
  if (!isFounderEmail(user.email)) notFound();

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 py-6 sm:px-7">
      <h1 className="m-0 text-2xl font-semibold">AI</h1>
    </main>
  );
}
