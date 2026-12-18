import { EditScreen } from "@/components/admin/tutorPanel/YouScreens";
import { requirePanelViewer } from "@/lib/tutorPanel/founderGate";
import { loadSample } from "@/lib/tutorPanel/loadSample";

export const dynamic = "force-dynamic";

export default async function EditPage() {
  await requirePanelViewer();
  const sample = await loadSample();
  return <EditScreen start={sample?.name ?? ""} />;
}
