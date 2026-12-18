/* -------------------------------------------------------------------------- */
/*  The words of /accent. A demo for accent coaches and their students.       */
/*                                                                            */
/*  Two clips of one line. The Slavic take (public/examples/                  */
/*  slavic-accent-sample.mp3) stays on one note and stops between             */
/*  "costumes" and "all". The corrected clip is the same line with the        */
/*  voice moving (public/examples/founder-take-ai.mp3, the example drill's    */
/*  AI clip). A new clip needs new signs. The AI clip keeps its label.        */
/*                                                                            */
/*  This page does not mention fillers: the drill here is the voice moving,   */
/*  not a filler count.                                                       */
/* -------------------------------------------------------------------------- */

/** The Slavic-accent take. */
export const ACCENT_CLIP_SRC = "/examples/slavic-accent-sample.mp3";
/** The same line, with the voice moving. */
export const ACCENT_CORRECTED_SRC = "/examples/founder-take-ai.mp3";

export const ACCENT_COPY = {
  title: "Accent practice, in three steps",
  description:
    "A demo for accent coaches. Hear a short line with a Slavic accent, then the same line corrected, then say it back.",
  lede: "This is a demo. Hear the accent, then the corrected voice, then say the line.",
  /** What this take says, so a student can say it back. */
  line: "All around actors, their costumes, all that was really great.",
  listen: {
    title: "Listen",
    lede: "Press play. This is a Slavic accent.",
    /** The accessible name of the clip. */
    clip: "Slavic accent",
    signs: ["Stays on one note", "Stops in the middle", "Sounds flat"],
  },
  corrected: {
    title: "Corrected voice",
    lede: "Press play. The same line, with the voice moving.",
    signs: ["Goes up and down", "Flows without long stops", "Sounds sure and alive"],
  },
  try: {
    title: "Say it back",
    lede: "Say the same line out loud. Copy the corrected voice.",
  },
} as const;
