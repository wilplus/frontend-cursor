/* -------------------------------------------------------------------------- */
/*  life/copy — EVERY user-visible string on the Life Panel, in one file       */
/*                                                                            */
/*  ⚠ FOUNDER SIGN-OFF REQUIRED BEFORE SHIP (LIVE LOOP fence, R13).            */
/*  User-facing copy on a live surface needs sign-off, and "small" is not an   */
/*  exemption. It lives here rather than inline in twelve components so the    */
/*  review is one file, not a diff hunt. Components import from here; a string */
/*  literal in a panel component is a review failure.                          */
/*                                                                            */
/*  The five items the FE prompt names explicitly are marked SIGN-OFF below:   */
/*  the guide page, the consent screen (including retention), the             */
/*  #-before-setup redirect line, the delete confirmation, and the empty       */
/*  states on all eight views.                                                */
/*                                                                            */
/*  House rules applied throughout:                                           */
/*    · No em-dashes (founder rule). Commas or periods.                        */
/*    · No number that reads as a verdict: no percentage, no streak, no        */
/*      completion ring, no "consistency" (N4 / AC-9).                         */
/*    · No nudge language: nothing says you missed a day, fell behind, or      */
/*      should come back. Not typing means living, not failing (N3 / L-4).     */
/* -------------------------------------------------------------------------- */

/* SETUP_GATE_REDIRECT is deliberately gone (BE, 2026-07-26, superseding §6.2).
 *
 * A `#` typed before onboarding is finished now falls through EXACTLY like an
 * ordinary chat turn: no life row, no redirect line, no card. So there is no
 * copy for this state, and adding some back would be a bug.
 *
 * §6.2's original rule was the opposite: keep the note and replay it, so the
 * tag never teaches the user that reaching for it costs something. The backend
 * is right that a half-working tag teaches that LOUDER, not more quietly. It
 * answers, looks like it understood, and produces nothing. A user who never
 * onboards now leaves no life rows at all, which is also the better privacy
 * answer for a public feature.
 *
 * It was also, on this side, never rendered: the string existed and no
 * component read it. `copy.test.ts` now asserts every export here is actually
 * imported somewhere, so the next one cannot sit around unnoticed. */

/** View chrome. Short, factual, no exhortation. */
export const VIEWS = {
  principles: {
    title: "Principles",
    lede: "What you took away, in your own words.",
  },
  /** Strengths (backend N241 N1, signed N258): its own pill after Principles. */
  strengths: { title: "Strengths", lede: "What you're good at, in your own notes." },
  wins: { title: "Wins", lede: "Kept, so they are there when you need them." },
  phrases: {
    title: "Phrases",
    lede: "Your own lines, ready to come back at the right moment.",
  },
  today: { title: "Today", lede: "" },
  week: { title: "Week", lede: "Sunday. What held, what did not, and one change." },
  goals: {
    title: "Goals",
    lede: "Three bets, in order. The order is the point.",
  },
  timeline: { title: "Timeline", lede: "" },
  distractions: {
    title: "Distractions",
    lede: "Each one next to the change that answers it.",
  },
  strategy: { title: "Strategy", lede: "" },
  data: { title: "Your data", lede: "" },
  /* Prayer is NOT here, and must not be added back (founder 2026-08-04).
   *
   * willpowerlab.com is the voice app. Prayer is a SEPARATE web app on
   * pompeiana.willpowerlab.com, joined to this one only by the shared
   * WillpowerLab login. It is not a view of this app, not an entry in this
   * app's menu, and this app holds no word for it. A title here is what let
   * it be linked from a menu at all, so the copy goes with the entry. */
  setup: {
    title: "Setup",
    // FE-10 — retired. This grey supporting paragraph rendered on setup screen
    // 1 only, which is what made screen 1 the odd one out among the nine.
    // Left empty rather than deleted so the VIEWS shape stays uniform.
    lede: "",
  },
} as const;

/** Card copy for the three proposal types (N5). "Proposed" is never softened
 *  into something that reads as already done. */
export const CARDS = {
  proposedBadge: "Proposed",
  yoursBadge: "Yours",
  warrantLabel: "Because of your own principle",
  contradictsLabel: "This is what it contradicts",
  approve: "Approve",
  dismiss: "Dismiss",
  dismissed: "Dismissed. It will not be proposed again.",
  reportOnly:
    "This touches a part of the document you edit by hand. It is reported, not proposed.",
  conflictTitle: "These two pull against each other",
  conflictHelp: "Both are yours. Weigh them yourself, this does not pick.",
  retireQuestion: "Does this retire it?",
  retireYes: "Yes, retire it",
  retireNo: "No, keep both",
  retireKept: "Both stay active.",
  expiresPrefix: "Expires",
} as const;

