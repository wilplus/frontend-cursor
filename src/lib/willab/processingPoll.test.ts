/*
STORY    As a speaker, I want the chat to notice my finished Take however long it took, so that the next Take is never blocked.
OUTCOME
  O1  A Take that processes for minutes is still read until it settles, less often
      as time passes, so the hosted database is not read every 2 s for minutes.
PROVES   O1 -> reads at least every 2 s at first, keeps reading after ten minutes
               but fewer times, and stops when asked
*/
import { afterEach, describe, expect, it, vi } from "vitest";
import { pollWhileProcessing } from "./processingPoll";

afterEach(() => vi.useRealTimers());

describe("reading while a Take processes", () => {
  it("keeps reading a slow Take, less often, until it is stopped", () => {
    vi.useFakeTimers();
    const read = vi.fn();
    const stop = pollWhileProcessing(read);
    vi.advanceTimersByTime(45_000);
    const firstMinute = read.mock.calls.length;
    vi.advanceTimersByTime(10 * 60_000);
    const later = read.mock.calls.length - firstMinute;
    expect(firstMinute).toBeGreaterThanOrEqual(20);
    expect(later).toBeGreaterThan(0);
    expect(later).toBeLessThan(10 * 60 / 2);
    stop();
    vi.advanceTimersByTime(60_000);
    expect(read.mock.calls.length).toBe(firstMinute + later);
  });
});
