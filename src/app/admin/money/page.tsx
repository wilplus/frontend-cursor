import { MoneyScreen } from "@/components/admin/tutorPanel/MoneyScreens";
import { requirePanelViewer } from "@/lib/tutorPanel/founderGate";
import { loadSample } from "@/lib/tutorPanel/loadSample";

export const dynamic = "force-dynamic";

export default async function MoneyPage() {
  await requirePanelViewer();
  return <MoneyScreen sample={await loadSample()} />;
}
