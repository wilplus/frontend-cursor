"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const FOUNDER = ["/admin/users", "/admin/rings", "/admin/project-deletions"];

/** Founder pages keep their look. The left menu is gone, so You is the way back. */
export function FounderBack() {
  const path = usePathname() || "";
  const show = FOUNDER.some((root) => path === root || path.startsWith(`${root}/`));
  if (!show) return null;
  return (
    <p className="px-6 py-3">
      <Link href="/admin/you" className="text-[18px] text-[#121212]">
        You
      </Link>
    </p>
  );
}
