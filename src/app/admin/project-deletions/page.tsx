"use client";

import { useEffect, useState } from "react";
import { notFound } from "next/navigation";
import AdminGate from "@/components/admin/AdminGate";
import { withSessionBearer } from "@/lib/api/sessionBearer";
import { ProjectDeletionQueue } from "@/components/admin/ProjectDeletionQueue";

/** Operator queue for project deletions (P1, N8). The founder's alone (N827). */
export default function AdminProjectDeletionsPage() {
  const [founder, setFounder] = useState<boolean | null>(null);

  useEffect(() => {
    let live = true;
    void withSessionBearer({ cache: "no-store" })
      .then((init) => fetch("/api/v2/admin/whoami", init))
      .then((response) => (response.ok ? response.json() : null))
      .then((body) => live && setFounder(Boolean(body?.founder)))
      .catch(() => live && setFounder(false));
    return () => {
      live = false;
    };
  }, []);

  if (founder === false) notFound();
  if (founder !== true) return null;

  return (
    <AdminGate>
      <ProjectDeletionQueue />
    </AdminGate>
  );
}
