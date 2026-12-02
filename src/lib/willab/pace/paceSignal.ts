/** Generic live cadence for the existing practice and tuning screens. */
export const FRAME_MS = 10;

export function zoneLevel(x: number): number {
  const d = Math.abs(x);
  if (d <= 0.45) return 0;
  if (d < 0.55) return (d - 0.45) / 0.1;
  if (d <= 0.85) return 1;
  if (d < 0.92) return 1 + (d - 0.85) / 0.07;
  return 2;
}

/* ── The live scale: no windows, no delay (founder 2026-10-24) ─────────────── */

/** What can be known at once, every 10 ms: is the voice on, how long has the
 *  speaker been talking since the last pause, and how long has the current
 *  pause run. No average, so nothing waits. */
export type InstantRead = {
  voiced: boolean;
  /** Talking since the last pause (gaps under minGapMs are part of it). */
  runMs: number;
  /** The pause happening now (0 while talking). */
  pauseMs: number;
  floorDb: number;
  db: number;
  /** 0..1: how much of the last moment (about activityTauMs) had voice in
   *  it, updated every 10 ms. 0 in silence, 1 talking with no gaps. */
  activity: number;
};

export type InstantConfig = {
  /** Voice is this far over the room, for voiceOnMs, to turn on... */
  voiceMarginDb: number;
  voiceOnMs: number;
  /** ...and stays on until it falls under the room plus this. */
  silenceMarginDb: number;
  /** A gap shorter than this is between words, not a pause. */
  minGapMs: number;
  /** Time constant of `activity`: how fast the dot follows the voice. */
  activityTauMs: number;
  /** A sound counts as voice only this voice-like (0..1, see periodicity):
   *  a voice has pitch, a breath, a click or a rustle does not. */
  minPeriodicity: number;
  /** In silence the dot falls at a steady speed, slowly: from 1 to 0.5 in
   *  fallUpperMs, from 0.5 to 0 in fallLowerMs (founder 2026-10-24). */
  fallUpperMs: number;
  fallLowerMs: number;
  /** While speaking the dot first jumps from 0 to the middle (0.5) in
   *  riseJumpMs of voice, then climbs gently from 0.5 to 0.65 in riseBaseMs,
   *  then riseMidBoost times faster to 0.75 and riseTopBoost times faster to
   *  1: fluent speech with too few pauses speeds up towards the end
   *  (founder 2026-10-24). */
  riseJumpMs: number;
  riseBaseMs: number;
  riseMidBoost: number;
  riseTopBoost: number;
};
export const INSTANT_CONFIG: InstantConfig = {
  voiceMarginDb: 14,
  voiceOnMs: 70,
  silenceMarginDb: 4,
  minGapMs: 250,
  activityTauMs: 300,
  minPeriodicity: 0.62,
  fallUpperMs: 2600, // doubled after the founder's first try (2026-10-24)
  fallLowerMs: 5000,
  riseJumpMs: 400,
  riseBaseMs: 1300, // slightly quicker past the middle (founder 2026-10-24)
  riseMidBoost: 1.25,
  riseTopBoost: 1.37,
};

/** How voice-like a stretch of sound is, 0..1: the best normalised
 *  autocorrelation over the lags of a speaking voice's pitch (80-400 Hz).
 *  Voiced speech repeats itself and scores high (0.7 and up); a breath,
 *  hiss, a click or a rustle is random and scores low (under 0.4). */
export function periodicity(x: Float32Array, sampleRate: number, onPitch?: (hz: number | null) => void): number {
  const minLag = Math.floor(sampleRate / 400);
  const maxLag = Math.ceil(sampleRate / 80);
  const n = x.length - maxLag;
  if (n <= minLag) { onPitch?.(null); return 0; }
  let best = 0;
  const matches = onPitch ? new Float32Array(maxLag + 1) : null;
  for (let lag = minLag; lag <= maxLag; lag++) {
    let xy = 0;
    let xx = 0;
    let yy = 0;
    for (let i = 0; i < n; i++) {
      const a = x[i];
      const b = x[i + lag];
      xy += a * b;
      xx += a * a;
      yy += b * b;
    }
    const r = xx > 0 && yy > 0 ? xy / Math.sqrt(xx * yy) : 0;
    if (r > best) best = r;
    if (matches) matches[lag] = r;
  }
  if (matches && onPitch) {
    // Select the earliest strong local peak. The strongest can be a
    // multiple of the fundamental and would drop the display an octave.
    const lag = matches.findIndex((r, i) => i >= minLag && i <= maxLag
      && r >= Math.max(0.7, best * 0.92) && r >= (matches[i - 1] ?? 0) && r >= (matches[i + 1] ?? 0));
    onPitch(lag > 0 ? sampleRate / lag : null);
  }
  return best;
}

export class InstantMeter {
  /** Settings may be changed while listening (the tuning sliders). */
  cfg: InstantConfig;
  private activity = 0;
  private floor: number | null = null;
  private voiced = false;
  private loudRun = 0;
  // Before anyone speaks it is one long pause.
  private gapRun = 100000;
  private runMs = 0;
  // The quietest level of the last 3 s, from a ring of 10 ms frames.
  private recent = new Float32Array(300).fill(Infinity);
  private at = 0;
  private frames = 0;

  constructor(cfg: Partial<InstantConfig> = {}) {
    this.cfg = { ...INSTANT_CONFIG, ...cfg };
  }

  push(db: number, voiceLike = 1): InstantRead {
    const c = this.cfg;
    this.frames += 1;
    // A microphone's first moments are often pure digital zeros, far quieter
    // than any real room. Taking that as the room made the real room look
    // like a voice, so the dot jumped to 1 at Start (founder 2026-10-24).
    // Such frames are silence and never the room.
    if (!Number.isFinite(db) || db < -100) return this.silent(db);
    // The room is the quietest moment of the last 3 s, always. Speech has
    // dips between words, so a voice still stands out; steady noise (a fan,
    // traffic, a microphone settling) has none, so within a couple of
    // seconds it becomes the room and reads as silence. Before, the room was
    // learned only while nobody spoke, so a louder room could read as a
    // voice that never stopped and push the dot to 1 (founder 2026-10-24).
    this.recent[this.at] = db;
    this.at = (this.at + 1) % this.recent.length;
    let quietest = Infinity;
    for (let i = 0; i < this.recent.length; i++) if (this.recent[i] < quietest) quietest = this.recent[i];
    if (this.floor === null) this.floor = db;
    else if (quietest < this.floor) this.floor += (quietest - this.floor) * 0.3;
    else this.floor = Math.min(quietest, this.floor + 0.1); // rises up to 10 dB a second
    const floor = this.floor;

    // The first 0.3 s after Start never counts as voice (the microphone's click).
    if (this.frames <= 30) return this.silent(db);
    // Voice is loud enough AND has pitch; it stays on while it is still
    // somewhat loud and somewhat pitched (a breath is neither for long).
    const pitched = voiceLike >= c.minPeriodicity;
    this.loudRun = db > floor + c.voiceMarginDb && pitched ? this.loudRun + 1 : 0;
    this.voiced = this.voiced
      ? db > floor + c.silenceMarginDb && voiceLike >= c.minPeriodicity - 0.2
      : this.loudRun * FRAME_MS >= c.voiceOnMs;

    if (this.voiced) this.gapRun = 0;
    else this.gapRun = Math.min(this.gapRun + 1, 100000);
    const pause = this.gapRun * FRAME_MS >= c.minGapMs;
    if (pause) this.runMs = 0;
    else this.runMs += FRAME_MS;

    return this.out(this.voiced, pause, floor, db);
  }

  private out(voiced: boolean, pause: boolean, floor: number, db: number): InstantRead {
    const c = this.cfg;
    if (voiced) {
      // Speaking: jump to the middle, climb gently to 0.65, then faster,
      // then faster still (speeds per ms).
      const gentle = 0.15 / Math.max(FRAME_MS, c.riseBaseMs);
      const speed =
        this.activity < 0.5
          ? 0.5 / Math.max(FRAME_MS, c.riseJumpMs)
          : this.activity < 0.65
            ? gentle
            : this.activity < 0.75
              ? gentle * c.riseMidBoost
              : gentle * c.riseTopBoost;
      // Founder 2026-10-24: from 0.6 to 0.75 the climb is 37% slower, from
      // 0.75 on 44% slower, unless the speaker has gone 22 s without even a
      // small pause: then nothing holds it back and it runs into the red.
      const unbroken = this.runMs >= 22000;
      const zone = this.activity >= 0.75 ? 0.56 : this.activity >= 0.6 ? 0.63 : 1;
      // 0.3 to 0.5 at half the base speed; the middle up at a quarter of it
      // (75% slower), on top of the 0.6 and 0.75 brakes (founder 2026-10-24).
      const brake = unbroken ? 1 : this.activity >= 0.5 ? zone * 0.25 : this.activity >= 0.3 ? 0.5 : 1;
      this.activity = Math.min(1, this.activity + speed * brake * FRAME_MS);
    } else if (!pause && this.activity <= 0.75) {
      // A gap between words (under minGapMs) is still speech: hold. Above
      // 0.75 even a small gap counts (below), so it comes back sooner.
    } else if (this.activity > 0.75) {
      // Founder 2026-10-25: above 0.75 any gap, even a small one, brings it
      // back towards 0.5 fast: 0.75 to 0.5 in about 0.5 s of quiet.
      this.activity = Math.max(0.5, this.activity - (0.5 * FRAME_MS) / 1000);
    } else {
      // Silence: fall slowly and steadily, slower still below 0.5, so a
      // breath or a gap between words only nudges it and only a real pause
      // brings it to 0 (founder 2026-10-24).
      const span = this.activity > 0.5 ? c.fallUpperMs : c.fallLowerMs;
      // Below 0.37 it sinks to 0 another 60% slower (founder 2026-10-25).
      // And between 0.4 and 0.6 it falls 50% slower (founder 2026-10-25).
      const sink = this.activity < 0.37 ? 0.4 : this.activity >= 0.4 && this.activity <= 0.6 ? 0.5 : 1;
      this.activity = Math.max(0, this.activity - (sink * 0.5 * FRAME_MS) / Math.max(FRAME_MS, span));
    }
    return {
      voiced,
      runMs: this.runMs,
      pauseMs: pause ? this.gapRun * FRAME_MS : 0,
      floorDb: floor,
      db,
      activity: this.activity,
    };
  }

  /** A frame that is silence whatever its level. */
  private silent(db: number): InstantRead {
    this.voiced = false;
    this.loudRun = 0;
    this.gapRun = Math.min(this.gapRun + 1, 100000);
    const pause = this.gapRun * FRAME_MS >= this.cfg.minGapMs;
    if (pause) this.runMs = 0;
    else this.runMs += FRAME_MS;
    return this.out(false, pause, this.floor ?? db, db);
  }
}
