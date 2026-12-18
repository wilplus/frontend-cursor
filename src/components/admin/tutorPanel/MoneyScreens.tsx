"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Sample } from "@/lib/tutorPanel/sample";
import { PriceBox } from "./SetupScreens";
import { Back, Bottom, Column, MainButton, Tabs, Title } from "./ui";

export function MoneyScreen({ sample }: { sample: Sample | null }) {
  const payments = sample?.payments ?? [];
  return (
    <Column>
      <header className="px-6 pb-2 pt-7">
        <Title>Money</Title>
      </header>
      <div className="flex-1 overflow-y-auto px-6 pb-6 pt-2">
        {sample ? (
          <>
            <div className="text-[64px] font-bold leading-[1.1] tracking-[-0.03em]">{sample.earned}</div>
            <p className="mt-1 text-[19px] text-[#6b6b6b]">earned this month</p>
          </>
        ) : null}
        <div className="mt-6 border-t border-[#efefef]">
          <Row label="Next payout" value={sample?.payout ?? ""} />
          <Row label="Your price" value={sample ? `€${sample.price} a month` : ""} />
        </div>
        <h2 className="mb-1 mt-8 text-[16px] font-semibold text-[#6b6b6b]">Payments</h2>
        {payments.map((payment) => (
          <div
            key={payment.name + payment.date}
            className="flex min-h-[56px] items-center justify-between border-b border-[#efefef] text-[18px]"
          >
            <span>
              {payment.name} <span className="text-[#6b6b6b]">· {payment.date}</span>
            </span>
            <span className="font-semibold">{payment.amount}</span>
          </div>
        ))}
      </div>
      <Bottom>
        <MainButton href="/admin/money/price">Change price</MainButton>
      </Bottom>
      <Tabs />
    </Column>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-h-[56px] items-center justify-between border-b border-[#efefef] text-[18px]">
      <span>{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}

export function PriceScreen({ start }: { start: string }) {
  const router = useRouter();
  const [price, setPrice] = useState(start);
  const ok = Number(price) > 0;
  return (
    <Column>
      <div className="flex h-16 items-center px-4">
        <Back href="/admin/money" label="Money" />
      </div>
      <div className="flex-1 px-6 pb-6 pt-4">
        <Title>Your price</Title>
        <p className="mt-3 text-[19px] text-[#6b6b6b]">What a student pays you each month.</p>
        <PriceBox price={price} onPrice={setPrice} />
      </div>
      <Bottom>
        <MainButton disabled={!ok} onClick={() => router.push("/admin/money")}>
          Save
        </MainButton>
      </Bottom>
    </Column>
  );
}
