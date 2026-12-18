import { FounderBack } from "@/components/admin/tutorPanel/FounderBack";

/** The left menu is gone (N831). Founder pages keep their look and link back to You. */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <FounderBack />
      {children}
    </>
  );
}
