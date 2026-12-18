"use client";

import AdminGate from "@/components/admin/AdminGate";

// The panel opens on an empty Home (N827). A tutor and the founder both
// land here. Step 5 fills it.
export default function AdminHomePage() {
  return (
    <AdminGate>
      <main className="px-6 py-10">
        <h1 className="text-2xl font-semibold tracking-tight">Home</h1>
      </main>
    </AdminGate>
  );
}
