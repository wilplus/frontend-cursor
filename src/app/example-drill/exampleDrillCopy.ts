/* -------------------------------------------------------------------------- */
/*  The words of /example-drill. Founder, the Claude Code chat, 2026-12-17:   */
/*  a demonstration for tutors. Their students see it in the app, in a        */
/*  simple chat, as three steps: the feedforward drill (a flat voice, then a  */
/*  charismatic one, each with its signs), the voice feedback drill as an     */
/*  extra (here only an animation) and the tutor's coach video. Then the      */
/*  science, privacy and what a tutor gets, in simple words ("make it really  */
/*  super simple as for 12 years old"; "max. 3 sizes of fonts").              */
/*                                                                            */
/*  The signs match the two clips as measured (Praat): his Take keeps a       */
/*  narrow pitch band and is broken by pauses; the AI clip moves through a    */
/*  wide band and runs on. A new clip needs new signs. The science answer     */
/*  stays within what the cited studies found (SPEC §9.3, N527 item 2).       */
/* -------------------------------------------------------------------------- */

export const EXAMPLE_DRILL_COPY = {
  title: "Your students see this in a simple chat app",
  description:
    "A demo for tutors: what your students see in a simple chat app. A voice drill, an extra drill and your coach video.",
  lede: "This is a demo. Press play and listen.",
  /** The chat's header: the tutor's own name goes here. */
  chatName: "Your name",
  feedforward: {
    title: "Drill: Feedforward",
    lede: "Hear your voice at its best. Then copy it.",
    flat: {
      head: "Flat voice",
      signs: ["Stays on one note", "Stops and starts", "Sounds unsure, or even shaky"],
    },
    charismatic: {
      head: "Charismatic voice",
      signs: ["Goes up and down", "Flows without long stops", "Sounds sure and alive"],
    },
  },
  feedback: {
    title: "Extra drill: Voice feedback",
    lede: "When you talk, the ball moves with your speed. Keep it in the green.",
    animation: "Here it's just an animation. The ball moves on its own.",
  },
  coach: {
    title: "Coach video",
  },
  faq: {
    items: [
      {
        q: "Does it work?",
        a: [
          "**Hear yourself at your best.** People who see or hear themselves doing something well get better at it and feel less nervous (Dowrick, 1999, 2012; Rickards-Schlichting et al., 2004). Most of these studies were with children and teens. We're still testing it with adults.",
          "**Watch your own signals.** Seeing a live signal from your own body helps you calm down (Goessl et al., 2017; Lehrer et al., 2020). Those studies used breathing and heart rate. This drill uses the same idea with your voice.",
          "**Call it excitement.** Nerves and excitement feel alike in the body. People who call their nerves excitement give better talks (Brooks, 2014; Gross, 2002). The coaching teaches this.",
        ],
      },
      {
        q: "Is my students' voice private?",
        a: [
          "This page is only a demo. The real app is a different one, and it runs on your student's own phone or computer.",
          "Their voice stays on that device. It isn't sent to a server, so it can't leak from one. No one uses it to train AI, and nothing they say is written down.",
          "One exception: to make the AI version of their voice, the recordings go to ElevenLabs, a voice AI company. Your students can skip that. Anything else that ever needs a server will ask first.",
        ],
      },
      {
        q: "What do I get as a tutor?",
        a: [
          "A practice tool with your name on it, for your students.",
          "You record 5 to 10 short videos of your usual exercises, once.",
          "Then you offer it as a subscription. Each student pays you a small amount every month. Each new student brings you income without taking more of your hours.",
          "**What it costs you.** It's free for now. Later, we plan to take a share of your subscription income, around 20 to 35%. If you have many students, you could pay a fixed price per month or per year instead. Nothing is set yet.",
        ],
      },
    ],
  },
} as const;
