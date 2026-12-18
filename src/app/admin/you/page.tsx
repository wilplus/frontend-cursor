import { YouScreen } from "@/components/admin/tutorPanel/YouScreens";
import { requirePanelViewer } from "@/lib/tutorPanel/founderGate";
import { loadSample } from "@/lib/tutorPanel/loadSample";

export const dynamic = "force-dynamic";

export default async function YouPage() {
  const viewer = await requirePanelViewer();
  return <YouScreen sample={await loadSample()} founder={viewer.founder} />;
}
