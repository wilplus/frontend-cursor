import type { Metadata } from "next";
import AccentDrill from "./AccentDrill";
import { ACCENT_COPY } from "./accentCopy";

/* -------------------------------------------------------------------------- */
/*  /accent — a public demo for accent coaches. /example-drill is a different */
/*  page and stays as it is. This address is its own canonical URL.           */
/* -------------------------------------------------------------------------- */

export const metadata: Metadata = {
  title: `${ACCENT_COPY.title} | WillpowerLab`,
  description: ACCENT_COPY.description,
  alternates: { canonical: "/accent" },
  openGraph: {
    title: `${ACCENT_COPY.title} | WillpowerLab`,
    description: ACCENT_COPY.description,
    url: "https://www.willpowerlab.com/accent",
    type: "website",
  },
};

export default function AccentPage() {
  return <AccentDrill />;
}
