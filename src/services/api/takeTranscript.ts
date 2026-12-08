import type { ReadoutPayload } from "@/components/willab/readout";

/** Preserve the speaker's raw words and the original slide or chunk order. */
export function takeTranscriptText(readout: ReadoutPayload): string {
  const slideText = readout.slideTranscripts
    .slice()
    .sort((a, b) => a.index - b.index)
    .map((part) => part.transcript.trim())
    .filter(Boolean);
  if (slideText.length > 0) return slideText.join("\n\n");

  const fullText = readout.fullTranscriptChunks
    .slice()
    .sort((a, b) => a.index - b.index)
    .map((part) => part.transcript.trim())
    .filter(Boolean);
  if (fullText.length > 0) return fullText.join("\n\n");

  return readout.snippets
    .slice()
    .sort((a, b) => a.startOffsetMs - b.startOffsetMs)
    .map((snippet) => snippet.transcript.trim())
    .filter(Boolean)
    .join("\n\n");
}
