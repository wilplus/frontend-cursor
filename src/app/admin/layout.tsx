import AdminGate from "@/components/admin/AdminGate";
import { FounderBack } from "@/components/admin/tutorPanel/FounderBack";
import { panelPreviewOpen } from "@/lib/panelPreview";

/** The left menu is gone (N831). A tutor still has to be an admin (N827).
 *  Founder pages keep their look and link back to You. */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  if (panelPreviewOpen()) return children;
  return (
    <AdminGate>
      <FounderBack />
      {children}
    </AdminGate>
  );
}
