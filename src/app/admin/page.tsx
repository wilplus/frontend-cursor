import { StudentsScreen } from "@/components/admin/tutorPanel/StudentsScreen";
import { requirePanelViewer } from "@/lib/tutorPanel/founderGate";
import { loadSample } from "@/lib/tutorPanel/loadSample";

export const dynamic = "force-dynamic";

export default async function AdminHomePage() {
  await requirePanelViewer();
  return <StudentsScreen sample={await loadSample()} />;
}
