import { PersonScreen } from "@/components/admin/tutorPanel/PersonScreen";
import { requirePanelViewer } from "@/lib/tutorPanel/founderGate";
import { loadSample } from "@/lib/tutorPanel/loadSample";

export const dynamic = "force-dynamic";

export default async function StudentPage({ params }: { params: { id: string } }) {
  await requirePanelViewer();
  const sample = await loadSample();
  const student = sample?.students.find((row) => row.id === params.id) ?? null;
  return <PersonScreen student={student} />;
}
