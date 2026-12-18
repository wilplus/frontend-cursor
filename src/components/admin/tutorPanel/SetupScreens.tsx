"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { markSetupFinished } from "@/lib/tutorPanel/setup";
import { Bottom, Column, MainButton, QuietButton, StepBar, Title } from "./ui";

export function SetupName({ start }: { start: string }) {
  const [name, setName] = useState(start);
  const ok = name.trim().length > 0;
  return (
    <Column>
      <StepBar step={1} />
      <div className="flex-1 px-6 pb-6 pt-4">
        <Title>What&apos;s your name?</Title>
        <p className="mt-3 text-[19px] text-[#6b6b6b]">Your students see it.</p>
        <input
          aria-label="Your name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="mt-8 min-h-[68px] w-full rounded-2xl border-2 border-[#e2e2e2] px-[18px] text-[24px] font-medium"
        />
      </div>
      <Bottom>
        <MainButton href="/admin/setup/2" disabled={!ok}>Next</MainButton>
      </Bottom>
    </Column>
  );
}

export function SetupPrice({ start }: { start: string }) {
  const [price, setPrice] = useState(start);
  const ok = Number(price) > 0;
  return (
    <Column>
      <StepBar step={2} back="/admin/setup/1" />
      <div className="flex-1 px-6 pb-6 pt-4">
        <Title>Your price</Title>
        <p className="mt-3 text-[19px] text-[#6b6b6b]">What a student pays you each month.</p>
        <PriceBox price={price} onPrice={setPrice} />
        <p className="mt-4 text-[18px] text-[#6b6b6b]">Students start with a free trial.</p>
      </div>
      <Bottom>
        <MainButton href="/admin/setup/3" disabled={!ok}>Next</MainButton>
      </Bottom>
    </Column>
  );
}

export function PriceBox({
  price,
  onPrice,
}: {
  price: string;
  onPrice: (value: string) => void;
}) {
  return (
    <label className="mt-8 flex min-h-[96px] items-center gap-0.5 rounded-2xl border-2 border-[#e2e2e2] px-5 text-[44px] font-bold">
      €
      <input
        aria-label="Price per month"
        type="number"
        min={1}
        inputMode="numeric"
        value={price}
        onChange={(event) => onPrice(event.target.value)}
        className="min-w-0 flex-1 border-0 bg-transparent p-0 text-[44px] font-bold outline-none"
      />
      <span className="text-[19px] font-medium text-[#6b6b6b]">a month</span>
    </label>
  );
}

export function SetupPaid() {
  return (
    <Column>
      <StepBar step={3} back="/admin/setup/2" />
      <div className="flex-1 px-6 pb-6 pt-4">
        <Title>Get paid</Title>
        <p className="mt-3 text-[19px] text-[#6b6b6b]">
          Stripe sends the money to your bank on the 1st of each month.
        </p>
      </div>
      <Bottom>
        <MainButton href="/admin/setup/4">Connect Stripe</MainButton>
        <QuietButton href="/admin/setup/4">Later</QuietButton>
      </Bottom>
    </Column>
  );
}

export function SetupInvite({ link }: { link: string }) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const copy = () => {
    if (link) void navigator.clipboard?.writeText(link);
    setCopied(true);
  };
  const done = () => {
    markSetupFinished();
    router.push("/admin");
  };
  return (
    <Column>
      <StepBar step={4} back="/admin/setup/3" />
      <div className="flex-1 px-6 pb-6 pt-4">
        <Title>Invite your first student</Title>
        <p className="mt-3 text-[19px] text-[#6b6b6b]">Send them this link. They start free.</p>
        {link ? (
          <div className="mt-8 rounded-2xl bg-[#f4f4f4] p-5 text-[20px] font-semibold break-all">
            {link}
          </div>
        ) : null}
        {copied ? (
          <p className="mt-4 text-[18px] text-[#6b6b6b]">
            Copied. Paste it in a message to your student.
          </p>
        ) : null}
      </div>
      <Bottom>
        {copied ? (
          <MainButton onClick={done}>Done</MainButton>
        ) : (
          <MainButton onClick={copy}>Copy link</MainButton>
        )}
      </Bottom>
    </Column>
  );
}
