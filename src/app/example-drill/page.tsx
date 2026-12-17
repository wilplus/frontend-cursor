import type { Metadata } from "next";
import ExampleDrill from "./ExampleDrill";
import { EXAMPLE_DRILL_COPY } from "./exampleDrillCopy";

/* -------------------------------------------------------------------------- */
/*  /example-drill — the demo for tutors (backend N821 to N824). Since        */
/*  2026-12-17 the same page is also the web landing, "/"; this address stays */
/*  live (founder: "still keep the old url still active"), and "/" is the     */
/*  canonical one, so search engines list the page once. /example comes here. */
/* -------------------------------------------------------------------------- */

export const metadata: Metadata = {
  title: `${EXAMPLE_DRILL_COPY.title} | WillpowerLab`,
  description: EXAMPLE_DRILL_COPY.description,
  alternates: { canonical: "/" },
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
