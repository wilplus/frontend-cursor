/** Same mono PCM contract as backend services/voice_feedback_features.py. */
export const MIC_FEEDBACK_VERSION = "mic-1";
const RATE = 12_000;
const WINDOW_SECONDS = 3;
const FRAME = RATE / 50;

export type VoiceTool = "sniper" | "pause" | "pitch" | "loudness";
type Measures = Partial<Record<VoiceTool, number>>;
const mean = (values: number[]) => values.reduce((total, value) => total + value, 0) / values.length;

function pitch(samples: Float64Array, start: number) {
  const low = RATE / 500;
  const high = RATE / 75;
  const length = FRAME * 2 - high - 1;
  const corr: number[] = [];
  for (let lag = low - 1; lag <= high + 1; lag++) {
    let cross = 0, left = 0, right = 0;
    for (let i = 0; i < length; i++) {
      const a = samples[start + i];
      const b = samples[start + i + lag];
      cross += a * b;
      left += a * a;
      right += b * b;
    }
    corr.push(left > 0 && right > 0 ? cross / Math.sqrt(left * right) : 0);
  }
  const strong = Math.max(0.7, Math.max(...corr) * 0.92);
  const index = corr.findIndex((value, i) => value >= strong && value >= corr[i - 1] && value >= corr[i + 1]);
  return index < 0 ? null : 12 * Math.log2(RATE / (low + index - 1) / 100);
}

function peaks(levels: number[], voiced: boolean[]) {
  const smooth = levels.map((_, i) => mean(levels.slice(Math.max(0, i - 1), i + 2)));
  let count = 0, last = -6;
  for (let i = 1; i < smooth.length - 1; i++) {
    const level = smooth[i];
    if (voiced[i] && i - last >= 6 && smooth[i - 1] < level && level >= smooth[i + 1]
      && level - Math.min(...smooth.slice(Math.max(0, i - 6), i)) >= 3
      && level - Math.min(...smooth.slice(i + 1, i + 7)) >= 3) {
      count++;
      last = i;
    }
  }
  return count;
}

function countPauseFrames(voiced: boolean[]) {
  let paused = 0, gap = 0;
  for (const voice of voiced) {
    if (!voice) gap++;
    else {
      if (gap >= 10) paused += gap;
      gap = 0;
    }
  }
  return paused;
}

export function measureFeedbackWindow(pcm: Float32Array, sampleRate: number): Measures {
  if (pcm.length !== sampleRate * WINDOW_SECONDS) return {};
  const samples = Float64Array.from({ length: RATE * WINDOW_SECONDS }, (_, i) => {
    const position = i * sampleRate / RATE;
    const left = Math.floor(position);
    const mix = position - left;
    return pcm[left] * (1 - mix) + pcm[Math.min(left + 1, pcm.length - 1)] * mix;
  });
  const levels = Array.from({ length: WINDOW_SECONDS * 50 }, (_, i) => {
    let power = 0;
    for (const sample of samples.subarray(i * FRAME, (i + 1) * FRAME)) power += sample * sample;
    return 20 * Math.log10(Math.sqrt(power / FRAME) + 1e-9);
  });
  const peak = Math.max(...levels);
  if (peak < -58) return {};
  const voiced = levels.map(level => level >= Math.max(-58, peak - 26));
  const valid = levels.filter((_, i) => voiced[i]);
  const start = voiced.indexOf(true);
  const end = voiced.lastIndexOf(true) + 1;
  if (valid.length < 40 || end - start < 90) return {};
  const span = voiced.slice(start, end);
  const values: Measures = {
    pause: countPauseFrames(span) / span.length,
    loudness: mean(valid.slice(-Math.max(2, Math.floor(valid.length / 5)))) - mean(valid),
  };
  const count = peaks(levels.slice(start, end), span);
  if (count >= 2) values.sniper = count * 50 / span.length;
  const pitches: number[] = [];
  for (let i = 0; i < voiced.length - 1; i += 5) {
    if (voiced[i] && voiced[i + 1]) {
      const value = pitch(samples, i * FRAME);
      if (value !== null) pitches.push(value);
    }
  }
  if (pitches.length >= 8) {
    const centre = mean(pitches);
    values.pitch = Math.sqrt(mean(pitches.map(p => (p - centre) ** 2)));
  }
  return values;
}

export function listenToFeedbackWindows(onMeasure: (measures: Measures) => void) {
  let window = new Float32Array(0);
  let offset = 0;
  return (samples: Float32Array, sampleRate: number) => {
    const size = sampleRate * WINDOW_SECONDS;
    if (!samples.length || window.length !== size) {
      window = new Float32Array(size);
      offset = 0;
    }
    if (!samples.length) {
      onMeasure({});
      return;
    }
    let consumed = 0;
    while (consumed < samples.length) {
      const count = Math.min(size - offset, samples.length - consumed);
      window.set(samples.subarray(consumed, consumed + count), offset);
      consumed += count;
      offset += count;
      if (offset === size) {
        onMeasure(measureFeedbackWindow(window, sampleRate));
        const hop = Math.round(sampleRate / 2);
        window.copyWithin(0, hop);
        offset -= hop;
      }
    }
  };
}
