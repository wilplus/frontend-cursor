import type { Metadata } from "next";
import ExampleDrill from "../example-drill/ExampleDrill";
import { EXAMPLE_DRILL_COPY } from "../example-drill/exampleDrillCopy";
import { ACCENT_FLAT_SRC } from "./accentCopy";

/* -------------------------------------------------------------------------- */
/*  /accent — the example drill, with the uploaded Slavic take in the flat    */
/*  player. The corrected clip and every word stay as they are on             */
/*  /example-drill. That route is unchanged.                                  */
/* -------------------------------------------------------------------------- */

export const metadata: Metadata = {
  title: `${EXAMPLE_DRILL_COPY.title} | WillpowerLab`,
  description: EXAMPLE_DRILL_COPY.description,
  alternates: { canonical: "/accent" },
  openGraph: {
    title: `${EXAMPLE_DRILL_COPY.title} | WillpowerLab`,
    description: EXAMPLE_DRILL_COPY.description,
    url: "https://www.willpowerlab.com/accent",
    type: "website",
  },
};

export default function AccentPage() {
  return <ExampleDrill flatSrc={ACCENT_FLAT_SRC} />;
}
