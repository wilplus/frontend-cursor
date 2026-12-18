/* -------------------------------------------------------------------------- */
/*  The words of /accent. A demo for accent coaches and their students: one   */
/*  short line, said with a Slavic accent, then the melody to notice and the  */
/*  delivery to try.                                                          */
/*                                                                            */
/*  The clip is a single take, not a before-and-after pair (public/examples/  */
/*  slavic-accent-sample.mp3, the same mp3 shape as the example drill's       */
/*  clips). The line is the demo line. The pitch stays in a narrow band and   */
/*  the take stops between "costumes" and "all", so the signs below match     */
/*  this clip. A new clip needs new signs.                                    */
/*                                                                            */
/*  This page does not mention fillers: the drill here is the voice moving,   */
/*  not a filler count. The words are drafted for the founder's OK before     */
/*  the page is live (Never 4).                                               */
/* -------------------------------------------------------------------------- */

/** The one clip on /accent. */
export const ACCENT_CLIP_SRC = "/examples/slavic-accent-sample.mp3";

export const ACCENT_COPY = {
  title: "Accent practice, in three steps",
  description:
    "A demo for accent coaches. Listen to a short line said with a Slavic accent, notice the melody, then say it back.",
  lede: "This is a demo. Press play, listen, then say the line.",
  /** What this take says, so a student can say it back. */
  line: "All around actors, their costumes, all that was really great.",
  listen: {
    title: "Listen",
    lede: "Press play. This is a Slavic accent.",
    /** The accessible name of the clip. */
    clip: "Slavic accent",
  },
  notice: {
    title: "Notice the melody",
    lede: "Hear how the voice moves.",
    signs: ["Stays on one note", "Stops in the middle", "Sounds flat"],
  },
  try: {
    title: "Say it back",
    lede: "Say the same line out loud. Move your voice.",
    signs: ["Goes up and down", "Flows through the middle", "Sounds sure and alive"],
  },
} as const;
