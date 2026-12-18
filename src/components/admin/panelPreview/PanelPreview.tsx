"use client";

import { useState } from "react";
import {
  FOUNDER_TABS, MAIN_TABS, TUTOR, type PanelView,
} from "./copy";
import {
  CallsScreen, ChatFlow, DeletionsScreen, HomeScreen, PricesScreen,
  RingsScreen, SettingsScreen, StudentScreen, StudentsScreen,
} from "./screens";

const CHAT: PanelView[] = ["chat", "pick", "pay", "seeyou"];

export function PanelPreview() {
  const [asFounder, setAsFounder] = useState(true);
  const [view, setView] = useState<PanelView>("home");
  const tabs = asFounder ? [...MAIN_TABS, ...FOUNDER_TABS] : [...MAIN_TABS];
  const shown = tabs.some(([id]) => id === view) ? view : "";

  return (
    <div className="min-h-screen bg-white text-neutral-950">
      <p className="bg-neutral-100 px-4 py-2 text-center text-sm">
        Preview. These words are a draft.
        <button
          type="button"
          className="ml-3 underline"
          onClick={() => setAsFounder((on) => !on)}
        >
          {asFounder ? "See it as a tutor" : "See it as the founder"}
        </button>
      </p>
      <header className="border-b border-neutral-200 px-4 py-4">
        <p className="text-sm text-neutral-500">{TUTOR}</p>
        <nav className="mt-3 flex flex-wrap gap-2">
          {tabs.map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setView(id)}
              className={
                shown === id
                  ? "rounded-full bg-neutral-950 px-3 py-1 text-sm text-white"
                  : "rounded-full px-3 py-1 text-sm text-neutral-600"
              }
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setView("chat")}
            className={
              CHAT.includes(view)
                ? "rounded-full bg-neutral-950 px-3 py-1 text-sm text-white"
                : "rounded-full px-3 py-1 text-sm text-neutral-600"
            }
          >
            Student chat
          </button>
        </nav>
      </header>
      <Screen view={CHAT.includes(view) ? view : (shown || "home")} go={setView} />
    </div>
  );
}

function Screen({ view, go }: { view: PanelView; go: (next: PanelView) => void }) {
  if (view === "students") return <StudentsScreen open={() => go("student")} />;
  if (view === "student") return <StudentScreen />;
  if (view === "calls") return <CallsScreen />;
  if (view === "prices") return <PricesScreen />;
  if (view === "settings") return <SettingsScreen />;
  if (view === "rings") return <RingsScreen />;
  if (view === "deletions") return <DeletionsScreen />;
  if (CHAT.includes(view)) return <ChatFlow view={view} go={go} />;
  return <HomeScreen />;
}
