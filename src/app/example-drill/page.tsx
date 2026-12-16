import type { Metadata } from "next";
import ExampleDrill from "./ExampleDrill";
import { EXAMPLE_DRILL_COPY } from "./exampleDrillCopy";

/* -------------------------------------------------------------------------- */
/*  /example-drill — the landing's example on a page of its own (founder,     */
/*  the Claude Code chat, 2026-12-16): the same clips, walk lines and pace    */
/*  scale as "See an example", with notes beside them on what to tap, what    */
/*  you hear, and what the intonation and pacing drills are for.             */
/* -------------------------------------------------------------------------- */

export const metadata: Metadata = {
  title: `${EXAMPLE_DRILL_COPY.title} | WillpowerLab`,
  description: EXAMPLE_DRILL_COPY.description,
  alternates: { canonical: "/example-drill" },
  openGraph: {
    title: `${EXAMPLE_DRILL_COPY.title} | WillpowerLab`,
    description: EXAMPLE_DRILL_COPY.description,
    url: "https://www.willpowerlab.com/example-drill",
    type: "website",
  },
};

export default function ExampleDrillPage() {
  return <ExampleDrill />;
}
