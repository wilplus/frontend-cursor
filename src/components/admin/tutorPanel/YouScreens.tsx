"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Sample } from "@/lib/tutorPanel/sample";
import { Back, Bottom, Column, MainButton, Tabs, Title } from "./ui";

export function YouScreen({
  sample,
  founder,
}: {
  sample: Sample | null;
  founder: boolean;
}) {
  const name = sample?.name ?? "";
  const initials = initialsOf(name);
  return (
    <Column>
      <header className="px-6 pb-2 pt-7">
        <Title>You</Title>
      </header>
      <div className="flex-1 overflow-y-auto px-6 pb-6 pt-2">
        <span className="flex h-24 w-24 items-center justify-center rounded-full bg-[#f1f1f1] text-[36px] font-semibold">
          {initials}
        </span>
        <p className="mt-4 text-[26px] font-bold">{name}</p>
        <p className="mt-0.5 text-[18px] text-[#6b6b6b]">{sample?.address ?? ""}</p>
        <div className="mt-6 border-t border-[#efefef]">
          <Line label="Your price" value={sample ? `€${sample.price} a month` : ""} />
          <Line label="Payouts" value={sample ? "Stripe connected" : ""} />
        </div>
        {founder ? <FounderList /> : null}
      </div>
      <Bottom>
        <MainButton href="/admin/you/edit">Edit your profile</MainButton>
      </Bottom>
      <Tabs />
    </Column>
  );
}

function FounderList() {
  return (
    <div className="mt-6">
      <Link href="/admin/users" className="flex min-h-[56px] items-center border-b border-[#efefef] text-[18px]">
        Users
      </Link>
      <Link href="/admin/rings" className="flex min-h-[56px] items-center border-b border-[#efefef] text-[18px]">
        Rings
      </Link>
      <Link href="/admin/project-deletions" className="flex min-h-[56px] items-center border-b border-[#efefef] text-[18px]">
        Project deletions
      </Link>
    </div>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-h-[56px] items-center justify-between border-b border-[#efefef] text-[18px]">
      <span>{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}

function initialsOf(name: string): string {
  const letters = name.trim().split(/\s+/).filter(Boolean).map((word) => word[0]).join("");
  return (letters.slice(0, 2) || "").toUpperCase();
}

export function EditScreen({ start }: { start: string }) {
  const router = useRouter();
  const [name, setName] = useState(start);
  const [photo, setPhoto] = useState(false);
  const ok = name.trim().length > 0;
  return (
    <Column>
      <div className="flex h-16 items-center px-4">
        <Back href="/admin/you" label="You" />
      </div>
      <div className="flex-1 px-6 pb-6 pt-4">
        <Title>Your profile</Title>
        <div className="mt-8 flex items-center gap-4">
          <span
            className="flex h-20 w-20 items-center justify-center rounded-full text-[30px] font-semibold"
            style={{ background: photo ? "#121212" : "#f1f1f1", color: photo ? "#fff" : "#121212" }}
          >
            {initialsOf(name)}
          </span>
          <button
            type="button"
            className="text-[18px] font-semibold underline"
            onClick={() => setPhoto((on) => !on)}
          >
            {photo ? "Remove photo" : "Add a photo"}
          </button>
        </div>
        <input
          aria-label="Your name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="mt-8 min-h-[68px] w-full rounded-2xl border-2 border-[#e2e2e2] px-[18px] text-[24px] font-medium"
        />
      </div>
      <Bottom>
        <MainButton disabled={!ok} onClick={() => router.push("/admin/you")}>
          Save
        </MainButton>
      </Bottom>
    </Column>
  );
}
