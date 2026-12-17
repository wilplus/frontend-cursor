/* -------------------------------------------------------------------------- */
/*  The words of /example-drill (founder, the Claude Code chat, 2026-12-17:   */
/*  "make the example clear; title at the top that it is a demonstration     */
/*  only; limit the texts ... remove the side notes ... the feedforward      */
/*  drill ... a supplementary voice feedback drill (animated example) ...    */
/*  an exemplary video from the coach ... the 3 sections sort of like FAQ    */
/*  below: science behind it, privacy, what you as a tutor get"). Science and */
/*  privacy follow the founder's own answer to a tutor, kept within what the  */
/*  cited studies found.                                                      */
/* -------------------------------------------------------------------------- */

export const EXAMPLE_DRILL_COPY = {
  demo: "Demonstration only",
  title: "How the voice drills work",
  description:
    "A demonstration of two voice drills: the feedforward drill, which plays your own voice at its best, and the voice feedback drill, which shows your pace live.",
  lede: "Nothing here records you. Press play and listen.",
  feedforward: {
    title: "The feedforward drill",
    lede: "Hear your own voice at its best. Then say it that way yourself.",
    before: {
      step: "1",
      label: "Before",
      head: "A flat voice that doesn't pull you in",
      note: "It could just as well be a shaky, trembling voice.",
    },
    after: {
      step: "2",
      label: "After",
      head: "The same voice, with charisma",
      note: "Made by AI from the speaker's own voice.",
    },
    then: "Then you say the line again, the way you just heard it.",
  },
  feedback: {
    tag: "Supplementary · animated example",
    title: "The voice feedback drill",
    lede: "Talk, and keep the ball in the green.",
    note: "Here the ball moves on its own. This page has no microphone.",
  },
  coach: {
    title: "Learn from a coach",
    lede: "A coach shows you how it's done.",
  },
  faq: {
    items: [
      {
        q: "The science behind it",
        a: [
          "**Feedforward (self-modelling).** Seeing or hearing yourself at your best builds the skill and eases public speaking and social anxiety (Dowrick, 1999, 2012; Rickards-Schlichting et al., 2004). Most of these studies were with children and teens, so we're still testing it with adults.",
          "**Voice feedback (biofeedback).** Watching a signal from your own body, live, is a well-established way to calm stress and anxiety (Goessl et al., 2017; Lehrer et al., 2020). Those studies used breathing and heart rate; this drill applies the same idea to your voice.",
          "**Reappraisal.** The coaching helps you read nerves as excitement, not as a threat (Gross, 2002; Brooks, 2014).",
        ],
      },
      {
        q: "Privacy",
        a: [
          "This page records nothing.",
          "The drills run on your own device. Your audio isn't sent to a server or used to train AI. They learn how your voice usually sounds and keep your settings in a small file on your device.",
          "Nothing you say is written down. If that's ever added, it will run on your device too.",
          "One exception today: to make the AI version of your voice, your recordings go to ElevenLabs, a voice AI company. That part is optional. Anything else that ever needs a server will say so first, and will be optional too.",
        ],
      },
      {
        q: "What do I get as a tutor?",
        a: [
          "A practice tool you offer your students under your own brand.",
          "You give them the drills. They practise between your lessons and pay you for this extra service.",
          "You set it up once and it keeps earning: passive income.",
        ],
      },
    ],
  },
} as const;
