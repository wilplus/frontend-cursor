import { PriceScreen } from "@/components/admin/tutorPanel/MoneyScreens";
import { requirePanelViewer } from "@/lib/tutorPanel/founderGate";
import { loadSample } from "@/lib/tutorPanel/loadSample";

export const dynamic = "force-dynamic";

export default async function PricePage() {
  await requirePanelViewer();
  const sample = await loadSample();
  return <PriceScreen start={sample ? String(sample.price) : ""} />;
}
