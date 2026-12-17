import type { Metadata } from "next";
import { headers } from "next/headers";
import { isAppUserAgent } from "@/lib/nativeAppAgent";
import { EXAMPLE_DRILL_COPY } from "./example-drill/exampleDrillCopy";
import LandingClient from "./page.client";

/* -------------------------------------------------------------------------- */
/*  / — the landing                                                            */
/*                                                                            */
/*  On the web it is the demo for tutors, exactly the page at /example-drill,  */
/*  with no "Sign in" and no call to action (founder, the Claude Code chat,    */
/*  2026-12-17: "can you make the demo actually the main landing page? and     */
/*  still keep the old url still active"; "delete the sign in and everything   */
/*  else, just exactly the demo page should be the landing page, no CTA there  */
/*  for now").                                                                 */
/*  The iPhone app keeps the first page by invitation (backend N471 item 4):   */
/*  the server knows the app by its user agent, so the demo never flashes      */
/*  there. Signed-in visitors are still sent to /chat (the middleware, with    */
/*  the client half as the fallback).                                          */
/* -------------------------------------------------------------------------- */

export const metadata: Metadata = {
  title: "WillpowerLab",
  description: EXAMPLE_DRILL_COPY.description,
  alternates: { canonical: "/" },
  openGraph: {
    title: "WillpowerLab",
    description: EXAMPLE_DRILL_COPY.description,
    url: "https://www.willpowerlab.com/",
    type: "website",
  },
};

export default function Home() {
  return <LandingClient app={isAppUserAgent(headers().get("user-agent"))} />;
}
