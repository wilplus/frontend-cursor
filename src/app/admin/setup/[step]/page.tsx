import { notFound } from "next/navigation";
import {
  SetupInvite,
  SetupName,
  SetupPaid,
  SetupPrice,
} from "@/components/admin/tutorPanel/SetupScreens";
import { requirePanelViewer } from "@/lib/tutorPanel/founderGate";
import { loadSample } from "@/lib/tutorPanel/loadSample";

export const dynamic = "force-dynamic";

export default async function SetupPage({ params }: { params: { step: string } }) {
  await requirePanelViewer();
  const sample = await loadSample();
  if (params.step === "1") return <SetupName start={sample?.name ?? ""} />;
  if (params.step === "2") return <SetupPrice start={sample ? String(sample.price) : ""} />;
  if (params.step === "3") return <SetupPaid />;
  if (params.step === "4") return <SetupInvite link={sample?.invite ?? ""} />;
  notFound();
}
