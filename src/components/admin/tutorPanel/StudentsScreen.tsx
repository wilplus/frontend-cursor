"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Sample, Student } from "@/lib/tutorPanel/sample";
import { setupFinished, unfinishedSetupPath } from "@/lib/tutorPanel/setup";
import { Bottom, Column, MainButton, Tabs, Title } from "./ui";

export function StudentsScreen({ sample }: { sample: Sample | null }) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const students = sample?.students ?? [];

  useEffect(() => {
    const next = unfinishedSetupPath(setupFinished());
    if (next) router.replace(next);
  }, [router]);

  const copy = () => {
    const link = sample?.invite ?? "";
    if (link) void navigator.clipboard?.writeText(link);
    setCopied(true);
  };

  return (
    <Column>
      <header className="px-6 pb-2 pt-7">
        <Title>Students</Title>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {students.map((student) => (
          <StudentRow key={student.id} student={student} />
        ))}
      </div>
      <Bottom>
        <MainButton onClick={copy}>{copied ? "Link copied" : "Invite a student"}</MainButton>
      </Bottom>
      <Tabs />
    </Column>
  );
}

function StudentRow({ student }: { student: Student }) {
  return (
    <Link
      href={`/admin/students/${student.id}`}
      className="flex min-h-[80px] items-center gap-3.5 border-b border-[#efefef] px-6 py-3 text-[#121212]"
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#f1f1f1] text-[19px] font-semibold">
        {student.initial}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[19px] font-semibold">{student.name}</span>
        <span
          className="flex items-center gap-2 text-[16px]"
          style={{ color: student.quiet ? "#c24700" : "#6b6b6b" }}
        >
          {student.quiet ? (
            <span className="h-2 w-2 shrink-0 rounded-full bg-[#c24700]" />
          ) : null}
          {student.status}
        </span>
      </span>
      <span className="text-[#9a9a9a]">›</span>
    </Link>
  );
}
