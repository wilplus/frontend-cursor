"use client";

import type { Student } from "@/lib/tutorPanel/sample";
import { Back, Bottom, Column, MainButton, Title } from "./ui";

export function PersonScreen({ student }: { student: Student | null }) {
  if (!student) {
    return (
      <Column>
        <div className="flex h-16 items-center px-4">
          <Back href="/admin" label="Students" />
        </div>
      </Column>
    );
  }
  return (
    <Column>
      <div className="flex h-16 items-center px-4">
        <Back href="/admin" label="Students" />
      </div>
      <div className="flex-1 overflow-y-auto px-6 pb-6 pt-4">
        <span className="flex h-20 w-20 items-center justify-center rounded-full bg-[#f1f1f1] text-[32px] font-semibold">
          {student.initial}
        </span>
        <div className="mt-4">
          <Title>{student.name}</Title>
        </div>
        <p className="mt-2 text-[18px] text-[#6b6b6b]">{student.plan}</p>
        <p
          className="mt-1 text-[18px] font-semibold"
          style={{ color: student.quiet ? "#c24700" : "#121212" }}
        >
          {student.status}
        </p>
        <h2 className="mb-1 mt-8 text-[16px] font-semibold text-[#6b6b6b]">Last drills</h2>
        {student.drills.map((drill) => (
          <div
            key={drill.what + drill.when}
            className="flex min-h-[56px] items-center justify-between border-b border-[#efefef] text-[18px]"
          >
            <span>{drill.what}</span>
            <span className="text-[#6b6b6b]">{drill.when}</span>
          </div>
        ))}
      </div>
      <Bottom>
        <MainButton href={`/admin/students/${student.id}/chat`}>
          Message {student.name}
        </MainButton>
      </Bottom>
    </Column>
  );
}
