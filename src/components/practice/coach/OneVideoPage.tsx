"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { oneFix, removeFix, type Fix } from "@/services/api/practice";
import { Film, QuietButton, Screen, Small, Text, Title, VideoButton, BlackButton } from "../ui";
import { COACH } from "../words";
import { Nothing, PushedTop, useRead } from "./CoachRoom";
import { useVideoUpload } from "./useVideoUpload";

/** A phone video takes about this long to get ready. */
const LOOK_AGAIN_MS = 4000;

/** One thing to fix and the coach's video for it. */
export default function OneVideoPage({ id }: { id: string }) {
  const { data, failed, again } = useRead(() => oneFix(id));
  const upload = useVideoUpload();
  const preparing = data?.video === "preparing";

  useEffect(() => {
    if (!preparing) return;
    const timer = setInterval(() => { void again(); }, LOOK_AGAIN_MS);
    return () => clearInterval(timer);
  }, [preparing, again]);

  if (!data) return <Nothing failed={failed} onAgain={() => { void again(); }} />;
  const note = upload.note ?? (data.video === "failed" ? COACH.failed : null);

  return (
    <Screen
      top={<PushedTop href="/coach/videos" back={COACH.videos} />}
      footer={(
        <>
          {note ? <Small alert>{note}</Small> : null}
          <UploadButton fix={data} percent={upload.percent} asks={upload.asks} onPick={(file) => { void upload.send(id, file).then(again); }} />
          {upload.percent === null ? <Remove id={id} /> : <Small>{COACH.keepOpen}</Small>}
          {upload.screen}
        </>
      )}
    >
      <Title>{data.title}</Title>
      <Shown fix={data} onBroken={() => { void again(); }} />
    </Screen>
  );
}

function Shown({ fix, onBroken }: { fix: Fix; onBroken: () => void }) {
  if (fix.video === "preparing") return <Text>{COACH.preparing}</Text>;
  return fix.video_url ? <Film src={fix.video_url} label={fix.title} onBroken={onBroken} /> : <Text>{COACH.howTo}</Text>;
}

function UploadButton({ fix, percent, asks, onPick }: { fix: Fix; percent: number | null; asks: () => boolean; onPick: (file: File) => void }) {
  if (percent !== null) return <BlackButton disabled onPress={() => undefined}>{COACH.sendingVideo(percent)}</BlackButton>;
  const has = Boolean(fix.video_url) || fix.video === "preparing";
  return <VideoButton asks={asks} onPick={onPick}>{has ? COACH.changeVideo : COACH.addVideo}</VideoButton>;
}

/** Two taps to remove, so one slip deletes nothing. */
function Remove({ id }: { id: string }) {
  const router = useRouter();
  const [sure, setSure] = useState(false);
  async function press() {
    if (!sure) {
      setSure(true);
      return;
    }
    const removed = await removeFix(id);
    if (removed.ok) router.push("/coach/videos");
    else setSure(false);
  }
  return <QuietButton onPress={() => { void press(); }}>{sure ? COACH.removeSure : COACH.remove}</QuietButton>;
}
