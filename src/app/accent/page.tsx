import type { Metadata } from "next";
import AccentDrill from "./AccentDrill";
import { EXAMPLE_DRILL_COPY } from "../example-drill/exampleDrillCopy";

/* -------------------------------------------------------------------------- */
/*  /accent — the example drill as it last looked, with the Slavic take in    */
/*  the flat wave player. The landing and /example-drill stay unchanged.      */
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
  return <AccentDrill />;
}
