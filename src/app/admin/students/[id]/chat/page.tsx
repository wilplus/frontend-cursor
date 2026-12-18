import { ChatScreen } from "@/components/admin/tutorPanel/ChatScreen";
import { requirePanelViewer } from "@/lib/tutorPanel/founderGate";
import { loadSample } from "@/lib/tutorPanel/loadSample";

export const dynamic = "force-dynamic";

export default async function StudentChatPage({ params }: { params: { id: string } }) {
  await requirePanelViewer();
  const sample = await loadSample();
  const student = sample?.students.find((row) => row.id === params.id) ?? null;
  return <ChatScreen student={student} sample={sample} />;
}
