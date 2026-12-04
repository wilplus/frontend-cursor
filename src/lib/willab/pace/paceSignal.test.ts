/*
STORY    The generic cadence guide follows the current microphone.
OUTCOME  Voice moves the guide and a sustained gap is recognized by the meter.
PROVES   "follows speech and qualifying gaps in the generic guide"
*/
import { expect, it } from "vitest";
import { InstantMeter } from "./paceSignal";
import { measureFeedbackWindow } from "@/components/willab/chats/training/voiceFeedbackFeatures";

it("follows speech and qualifying gaps in the generic guide", () => {
  const meter = new InstantMeter();
  for (let frame = 0; frame < 200; frame++) meter.push(-62, 0);
  for (let frame = 0; frame < 99; frame++) meter.push(-30, 1);
  expect(meter.push(-30, 1).activity).toBeGreaterThan(0.5);
  for (let frame = 0; frame < 21; frame++) meter.push(-62, 0);
  expect(meter.push(-62, 0).pauseMs).toBe(0);
  for (let frame = 0; frame < 7; frame++) meter.push(-62, 0);
  expect(meter.push(-62, 0).pauseMs).toBe(300);
});

it("measures a PCM fixture in the same units as the saved feedback reference", () => {
  const rate = 48000;
  const pcm = Float32Array.from({ length: 3 * rate }, (_, i) => {
    const time = i / rate;
    const gain = (0.12 + 0.075 * Math.sin(2 * Math.PI * 4 * time)) * (time >= 2.4 ? 0.65 : 1);
    return time >= 1 && time < 1.22 ? 0 : gain * Math.sin(2 * Math.PI * (time < 1.6 ? 200 : 250) * time);
  });
  const values = measureFeedbackWindow(pcm, rate);
  expect(values.sniper).toBeCloseTo(10 / 3, 5);
  expect(values.pause).toBeCloseTo(11 / 150, 5);
  expect(values.pitch).toBeCloseTo(1.93024, 4);
  expect(values.loudness).toBeCloseTo(-3.0776, 2);
  expect(measureFeedbackWindow(new Float32Array(pcm.length), rate)).toEqual({});
});
