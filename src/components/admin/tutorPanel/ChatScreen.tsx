"use client";

import { useState } from "react";
import type { Sample, Student } from "@/lib/tutorPanel/sample";
import { Back, Column } from "./ui";

export function ChatScreen({
  student,
  sample,
}: {
  student: Student | null;
  sample: Sample | null;
}) {
  const [draft, setDraft] = useState("");
  const [sent, setSent] = useState<string[]>([]);
  const text = draft.trim();

  const send = () => {
    if (!text) return;
    setSent((lines) => [...lines, text]);
    setDraft("");
  };

  return (
    <Column>
      <div className="flex h-16 items-center gap-3 border-b border-[#ececec] px-4">
        <Back href={student ? `/admin/students/${student.id}` : "/admin"} />
        {student ? (
          <>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f1f1f1] text-[15px] font-semibold">
              {student.initial}
            </span>
            <span className="text-[19px] font-semibold">{student.name}</span>
          </>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col gap-2.5 overflow-y-auto p-4">
        {sample ? (
          <>
            <div className="w-[85%] self-end rounded-[18px] border-[1.5px] border-[#e6e6e6] px-4 py-3.5">
              <div className="font-semibold">{sample.chat.drill}</div>
              <div className="text-[#6b6b6b]">{sample.chat.line}</div>
            </div>
            <div className="max-w-[85%] self-start rounded-[18px] bg-[#f1f1f1] px-3.5 py-2.5">
              {sample.chat.reply}
            </div>
          </>
        ) : null}
        {sent.map((line) => (
          <div
            key={line}
            className="max-w-[85%] self-end rounded-[18px] bg-[#121212] px-3.5 py-2.5 text-white"
          >
            {line}
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2 border-t border-[#ececec] px-3 pb-6 pt-2.5">
        <input
          aria-label="Message"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Write a message"
          className="min-h-12 min-w-0 flex-1 rounded-3xl border-2 border-[#e2e2e2] px-4 text-[17px]"
        />
        <button
          type="button"
          aria-label="Send"
          disabled={!text}
          onClick={send}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#121212] text-white disabled:opacity-35"
        >
          ↑
        </button>
      </div>
    </Column>
  );
}
