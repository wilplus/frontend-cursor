"use client";

import { useEffect, useRef, useState } from "react";
import UiLocaleProvider from "@/components/ui/UiLocaleProvider";
import { SpeakingIntroChoices } from "@/components/willab/SpeakingIntroChoices";
import { SpeakingDeadlineAction } from "@/components/willab/SpeakingDeadlineAction";
import { TakeConversation } from "@/components/willab/chats/TakeConversation";
import RecordingRoadmap from "@/components/willab/RecordingRoadmap";
import SnippetWavePlayer from "@/components/willab/SnippetWavePlayer";
import IdealTextMenu from "@/components/willab/IdealTextMenu";
import { IdealTextEditorLayer } from "@/components/willab/IdealTextEditor";
import { copyAiGeneratedText } from "@/lib/willab/aiGeneratedMark";

const scenes = ["Setup", "Slides", "Take review", "Ideal Text"] as const;
const slides = [{ title: "Opening slide", body: "First idea" }, { title: "Closing slide", body: "Second idea" }];

export default function ConversationControls() {
  const [scene, setScene] = useState<(typeof scenes)[number]>("Setup");
  const [ready, setReady] = useState(false);
  useEffect(() => { setReady(true); }, []);
  const [answer, setAnswer] = useState("");
  const [date, setDate] = useState("");
  const [slide, setSlide] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [clipStarted, setClipStarted] = useState(false);
  const lastClipTime = useRef(0);
  const [clipEnded, setClipEnded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [ideal, setIdeal] = useState("Rehearse the opening.");

  return <UiLocaleProvider initialLocale="en">
    <main data-iphone-chat className="flex h-[100dvh] flex-col gap-3 p-4">
      <p>{ready ? "Conversation controls ready" : "Loading conversation controls"}</p>
      <p>{"Scene " + scene}</p>
      <nav className="flex flex-wrap gap-3">{scenes.map(item =>
        <button type="button" className="min-h-11" key={item} onClick={() => setScene(item)}>{item}</button>
      )}</nav>
      {scene === "Setup" ? <>
        <SpeakingIntroChoices setup={{ step: "duration" }} options={["Five minutes", "Ten minutes"]} onAnswer={setAnswer} />
        {answer && <p>{"Selected " + answer}</p>}
        <SpeakingDeadlineAction setup={{ deadline_hint: { days_from_today: 1, time: "14:30" } }} onSave={setDate} />
        {date && <p>{/^\d{4}-\d{2}-\d{2} 14:30 .+$/.test(date) ? "Speaking date and zone saved" : "Incomplete speaking date"}</p>}
      </> : null}
      {scene === "Slides" ? <>
        <p>{slide === 0 ? "On the opening slide" : "On the closing slide"}</p>
        <RecordingRoadmap slides={slides} roots={[]} currentSlide={slide} onSlideChange={setSlide}
          presentationRef={null} composer={null} fillPane />
      </> : null}
      {scene === "Take review" ? <>
        <TakeConversation title="Take one" expanded={expanded} onExpandedChange={setExpanded}>
          <div onPlayingCapture={event => {
            const audio = event.target;
            if (audio instanceof HTMLAudioElement && audio.currentTime >= 0.9 && audio.currentTime < 1.45) setClipStarted(true);
          }} onTimeUpdateCapture={event => {
            const audio = event.target;
            if (audio instanceof HTMLAudioElement) lastClipTime.current = Math.max(lastClipTime.current, audio.currentTime);
          }} onPauseCapture={() => {
            if (lastClipTime.current >= 2.45) setClipEnded(true);
          }}>
            <SnippetWavePlayer seed="licensed-in-product-example" label="practice excerpt" src="/examples/founder-take-said.mp3"
              startOffsetMs={1000} durationMs={1500} />
          </div>
        </TakeConversation>
        {clipStarted && <p>Clip started at its selected moment</p>}
        {clipEnded && <p>Clip stopped at its boundary</p>}
      </> : null}
      {scene === "Ideal Text" ? <>
        <div className="flex justify-end"><IdealTextMenu arcId="simulator" saved={null} onSaved={() => {}}
          onEdit={() => setEditing(true)} copied={copied} onCopy={() => {
            void copyAiGeneratedText(ideal, "ideal-text").then(setCopied);
          }} /></div>
        {copied && <p>Text reached the clipboard</p>}
        <IdealTextEditorLayer open={editing} initial={ideal} onCancel={() => setEditing(false)}
          onSave={async text => { setIdeal(text); return true; }} />
      </> : null}
    </main>
  </UiLocaleProvider>;
}
