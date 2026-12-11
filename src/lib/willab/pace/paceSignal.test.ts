/*
STORY    The generic cadence guide follows the current microphone.
OUTCOME  Voice moves the guide and a sustained gap is recognized by the meter.
PROVES   "follows speech and qualifying gaps in the generic guide"
*/
import { expect, it } from "vitest";
import { InstantMeter } from "./paceSignal";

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
