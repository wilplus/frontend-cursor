import { YouScreen } from "@/components/admin/tutorPanel/YouScreens";
import { requirePanelViewer } from "@/lib/tutorPanel/founderGate";
import { loadSample } from "@/lib/tutorPanel/loadSample";

export const dynamic = "force-dynamic";

export default async function YouPage() {
  await requirePanelViewer();
  // Today's gate is the founder only, so the founder list is shown.
  return <YouScreen sample={await loadSample()} founder />;
}
