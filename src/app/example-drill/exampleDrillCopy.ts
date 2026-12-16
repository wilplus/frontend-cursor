/* -------------------------------------------------------------------------- */
/*  The words of /example-drill (founder, the Claude Code chat, 2026-12-16:   */
/*  "describe on the sides what you should click and what you will hear;     */
/*  the intonation training and the pacing training; based on the            */
/*  feedforward method of reducing the public speaking anxiety").            */
/*                                                                            */
/*  WHAT YOU HEAR IS MEASURED, NOT GUESSED. The two notes on the clips        */
/*  describe public/examples/*.mp3 as Praat measured them: his Take is broken */
/*  by five pauses and keeps a narrow pitch band; the AI clip is shorter,     */
/*  starts high, lifts again in the middle and falls clearly at the end.      */
/*  A new clip needs new notes.                                               */
/*                                                                            */
/*  THE CLAIMS STAY WITHIN THE EVIDENCE. The self-modelling studies are       */
/*  mostly video, many with children (backend SPEC §9.3 and its note in the   */
/*  decisions log), so the page says what is not known yet.                   */
/* -------------------------------------------------------------------------- */

/** "Try it with your talk": the first page, with its link field focused. */
export const TRY_HREF = "/#link";

export const EXAMPLE_DRILL_COPY = {
  title: "Two drills for a steadier voice",
  description:
    "An intonation drill and a pacing drill, shown on one real moment of a talk with the AI version of the speaker's own voice. Built on feedforward, to ease public speaking anxiety and the shaky voice that comes with it.",
  lede: "One real moment from our founder's Take, shared with his consent, as the app shows it after a Take. Play it from the top. The notes beside it say what to tap and what you'll hear.",
  steps: [
    {
      head: "Tap play",
      body: "You hear him as he said it. The words come in pieces, with stops between them, and his voice barely rises or falls.",
    },
    {
      head: "Then play the AI version",
      body: "The same line in his own voice, made by AI. It's quicker, and the voice moves: it starts high, lifts again in the middle and comes down clearly at the end.",
    },
    {
      head: "Watch the ball",
      body: "The pace scale wakes when the AI clip ends, or when you tap it. Nothing plays and the microphone stays off. The ball moves as a slow speaker's would: into the orange through the long pauses, then into the green once the pace evens out. In the app, it follows your voice.",
    },
  ],
  drills: {
    intonation: {
      name: "The intonation drill",
      body: "Nerves flatten the voice: it holds one pitch and each phrase stops short. Hearing your own line said with more movement, in your own voice, gives your ear a target. In the app you then say it again yourself.",
    },
    pacing: {
      name: "The pacing drill",
      body: "Nerves also push the pace around. Some speakers rush and run out of breath; others stall in long pauses. The game gives you one target while you talk about something you know: keep the ball in the green.",
    },
  },
  why: {
    head: "Why these two",
    paragraphs: [
      "Both drills use feedforward. Instead of grading what you did, they show you the next step and let you practise it. The idea comes from self-modelling research (Peter Dowrick): seeing or hearing yourself do something a little better than you can yet builds the belief that you can. That belief is what public speaking anxiety wears down.",
      "A shaky voice is part of the body's alarm, and you can't order it to stop. But it rarely comes alone. It travels with shallow breath, a rushed or stalled pace and a pitch held flat and tight. These drills work on the parts you can practise: a pace that leaves time to breathe, and a pitch that moves instead of holding tight.",
    ],
    unknown:
      "What we don't know yet: most self-modelling studies used video, and many were with children. Whether hearing an AI version of your own voice eases nerves before a talk is something we are still testing.",
  },
} as const;
