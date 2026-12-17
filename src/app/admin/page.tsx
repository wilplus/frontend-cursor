import { notFound, redirect } from "next/navigation";
import { isFounderEmail } from "@/lib/founder";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

// The panel opens on an empty Home (N827). Step 5 fills it.
export default async function AdminHomePage() {
  const supabase = createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?redirectTo=/admin");
  if (!isFounderEmail(user.email)) notFound();

  return (
    <main className="px-6 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Home</h1>
    </main>
  );
}
