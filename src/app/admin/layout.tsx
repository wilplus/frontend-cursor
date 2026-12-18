import AdminMenu from "@/components/admin/AdminMenu";
import { PanelPreview } from "@/components/admin/panelPreview/PanelPreview";
import { panelPreviewOpen } from "@/lib/panelPreview";

/** Every admin page sits inside the admin menu (founder 2026-10-14).
 *  PANEL_PREVIEW=1 replaces that menu with the N830 draft, locally only. */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  if (panelPreviewOpen()) return <PanelPreview />;
  return <AdminMenu>{children}</AdminMenu>;
}
