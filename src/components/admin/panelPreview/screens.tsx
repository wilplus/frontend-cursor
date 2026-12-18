"use client";

import { TUTOR, type PanelView } from "./copy";

function Page({ title, children, action }: {
  title: string;
  children: React.ReactNode;
  action?: { label: string; onClick: () => void };
}) {
  return (
    <main className="mx-auto max-w-xl px-6 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <div className="mt-6 space-y-4 text-base leading-relaxed">{children}</div>
      {action ? (
        <button
          type="button"
          onClick={action.onClick}
          className="mt-8 rounded-md bg-neutral-950 px-4 py-2 text-sm text-white"
        >
          {action.label}
        </button>
      ) : null}
    </main>
  );
}

export function HomeScreen() {
  return (
    <Page title="Home">
      <p>This month: €640 earned · 12 students · next payout 1 Jan</p>
      <p>Next calls: Tue 14:00 Marek 30 min · Wed 09:30 Ola</p>
      <p>Invite a student: anna.willpowerlab.com/c/x7k2</p>
    </Page>
  );
}

export function StudentsScreen({ open }: { open: () => void }) {
  return (
    <Page title="Students" action={{ label: "Open", onClick: open }}>
      <p>Marek · joined 3 Dec · last drill yesterday · paying</p>
    </Page>
  );
}

export function StudentScreen() {
  return (
    <Page title="Marek">
      <p>Joined 3 Dec · last drill yesterday · paying</p>
    </Page>
  );
}

export function CallsScreen() {
  return (
    <Page title="Calls" action={{ label: "Edit", onClick: () => undefined }}>
      <p>Students can book a call · On</p>
      <p>Your hours each week</p>
      <p>Length 30 min · a video link made for each call</p>
      <p>Upcoming: Tue 14:00 Marek, paid €25</p>
    </Page>
  );
}

export function PricesScreen() {
  return (
    <Page title="Prices" action={{ label: "Save", onClick: () => undefined }}>
      <p>The app, per month €29 · One call, 30 min €25</p>
      <p>Students see: €29 a month · calls €25</p>
      <p>WillpowerLab&apos;s share: free for now</p>
      <p>Payments in · Your invoices from WillpowerLab</p>
    </Page>
  );
}

export function SettingsScreen() {
  return (
    <Page title="Settings" action={{ label: "Connect Stripe", onClick: () => undefined }}>
      <p>Your name · {TUTOR}</p>
      <p>Photo</p>
      <p>Your address · anna.willpowerlab.com</p>
      <p>Payouts</p>
    </Page>
  );
}

export function RingsScreen() {
  return <Page title="Rings"><p /></Page>;
}

export function DeletionsScreen() {
  return <Page title="Project deletions"><p /></Page>;
}

export function ChatFlow({ view, go }: { view: PanelView; go: (next: PanelView) => void }) {
  if (view === "pick") {
    return (
      <Page title="Book a call with Anna" action={{ label: "Tuesday at 14:00", onClick: () => go("pay") }}>
        <p>30 min · €25</p>
        <p>Pick a time</p>
      </Page>
    );
  }
  if (view === "pay") {
    return (
      <Page title="Pay" action={{ label: "Pay €25", onClick: () => go("seeyou") }}>
        <p>Tuesday at 14:00 · 30 min · €25</p>
      </Page>
    );
  }
  if (view === "seeyou") {
    return (
      <Page title="See you Tuesday at 14:00">
        <p>The link</p>
      </Page>
    );
  }
  return (
    <Page title={TUTOR} action={{ label: "Book a call", onClick: () => go("pick") }}>
      <p>Top of the chat</p>
    </Page>
  );
}
