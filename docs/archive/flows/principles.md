# The principles: the Sunday note and life goals

**14 December 2026 · N810.** The Principles section, Sunday notes and life goals are retired. Previous instructions for starting them, generating cards or offering follow-ups are historical. The remaining notebook, Strengths, Your Why, privacy and coaching rules still apply. Owner access, export, erasure, archived requests and cancellation remain available. No stored content moves into another conversation.

> **Label: In force** · one of the rules, read in N95's order. Every doc and its label: [the master doc](https://github.com/wilplus/backend-cursor/blob/main/README.md) (N106).

A reflection and cohesion tool: grounding,
calm, and motivation that comes from who you want to be, a principled man
or woman (backend N182). The voice notebook's # notes feed it. The Sunday
note finds a pattern in them and suggests a principle; life goals work one
goal back from the horizon to this quarter; the principles are kept in the
Life Panel.

**How this page works**

- **§1 is the present.** A rule that changes is rewritten in place; its old
  wording goes to §6 as one line. Never a new file.
- A new feature, fix or amendment is **a line in §1, §2 or §6.**
- **The prototypes are the design** (§5); this page is their written record
  and the check when something is built.
- The decisions log (backend [`docs/SPEC-DECISIONS-LOG.md`](https://github.com/wilplus/backend-cursor/blob/main/docs/SPEC-DECISIONS-LOG.md)) keeps its
  N-numbers; an entry for this feature is two lines and a link here.
- No new words on screen without the founder's OK: every word is in §1 K.
- L and M keep the letters they had on the walk's page, where they were
  until 26 October 2026, so N158, N170 and N172 still point at the right
  rules (backend N182).

---

## 1. The rules

On iPhone, the bug choices and Sunday note actions use the native button appearance when supported. The reflection field uses the question shown in that conversation as its accessible name (N772).

### The lenses run in the chat (N691 item 5)

Strengths (N), life goals (M), your why (Q) and the Sunday note (L) are bubbles of the main chat, and the Sunday note is a principles bubble. Tapping one runs its script in the chat: Will's lines and the speaker's answers are chat bubbles at the end of the thread, the taps or the field take the composer's place until the script ends, with a ✕ beside them, and the conversation stays in the thread after it closes. The same calls save each answer. Where there is no chat (the Life Panel's pages), the lens keeps its own frame. `src/components/willab/chats/ChatLens.tsx`; preview `/dev/chat-lens`.

The personal-chat paperclip offers **Add a principle** when the account can open Principles. The existing consent and setup flow handles first use. Saving explicitly keeps the person’s words in their private principles. Cancel returns to the chat draft (N763).

### A · What it is, and who has it

0. **The note rests** (backend N483 item 7, founder 2026-11-04: "I am ready
   to give up the option to record short messages in the chat and find for
   it another place"). Will's chat has the shared composer with the mic
   slot inactive for notebook capture. Will no longer introduces the notebook from the Takes
   (5) or asks "Keep a voice notebook?". Everything already kept stays,
   and notes left on the phone still go. Its new place is decided with the
   walk and the way knowledge spreads. The rules below describe it as it
   was, for when it comes back.
1. One feature: the voice notebook's # notes (backend
   [`docs/WILL-LEARNING-PLAN.md`](https://github.com/wilplus/backend-cursor/blob/main/docs/WILL-LEARNING-PLAN.md) step 1), the Sunday note (L), life
   goals (M), and the principles in the Life Panel (`/panel/principles`)
   (N182). Beside them, three companions: strengths (N), what is in your
   control (O) and the sales framing (P) (N241).
2. Ring 5 and up, through the rings panel's rows `voice_notebook` and
   `life_goals`, each set to ring 5; nobody below ring 5. Ring 5 holds only
   people who know it is a test (N212, which widened N182's ring 6; N208).
3. The plan, the coach panel and a Take's summary never read or show the
   principles, the Sunday note or life goals (N182). The person's Speaking
   Coach conversation shows their Sunday note, weekly principles and
   Strengths (N683).
   The walk reads them in two places only, and the coach never sees either:
   after a Good job on a Clearer version, the walk may quote the speaker's
   own kept words (R, N268); and the walk's pick and its Clearer version
   read what the speaker noted themselves, never shown (S, N326, which
   amends N182 item 3 for these two only).
4. The Sunday note and Strengths open their existing lenses in Speaking
   Coach. Life goals open in the Principles chat and their lens. Saved
   principles remain in the Life Panel. The notebook's privacy and recording
   rules apply (N158, N172, N182, N683).
5. How it begins (N411, which replaces N195's three bubbles). The first
   time Will spots something, it introduces the notebook: "🎙 Tap the mic any
   time and say what's on your mind. It helps you catch negative thinking
   and self-sabotage. One privacy rule first:", then one grey bubble with
   the three privacy lines (K), then "Do you understand the rules and want
   this feature on?" with Yes | Not now. Before any note, the spotted
   message comes from the Takes (N411 item 5): once three Takes have their
   summaries, the first time the Lounge opens Will reads those three
   summaries and, when one strength shows in two of them, writes "We spotted
   a strength!" and the strength in one sentence ("In your last three Takes
   you …"; words only, a sentence with a number is dropped), then the intro
   and the ask. Nothing shows, no ask waits and nothing after a Take is held
   back; not while onboarded (A6). Will reads once per new Take; with no
   strength he writes nothing. After Not now, again only after three more
   Takes; after Yes, never. The first tap on the mic and the first typed "#"
   still ask as before. After that, the short line
   "🔒 Security disclaimer ›" sits under every message where Will spots
   something (the Sunday note's case, a strength, a strength again, a
   suggested principle) and under every fifth # note that names someone; a
   tap shows the three lines. Only a reminder: nothing is offered, changed
   or deleted (`NotebookPrivacy.tsx`; backend
   `voice_notebook.privacy_after_note`).
6. Never in the way of the onboarding (N243). While a speaker is
   onboarded, the notebook and its offers wait along with life goals,
   the Sunday note and the quarter's ask. Will's chat does not
   answer as the notebook, the Sunday note or life goals either.
   - Onboarded means: a new speaker, from the plan's first question to their
     first Take; a speaker who already has Takes, only while the plan's
     questions are asked ([the plan](the-plan.md) A2, A3, A5).
   - Afterwards it is as above. An ask that was due comes the next time it
     may.
   - Only where the plan reaches. The backend's `plan_flow.onboarding`
     decides.

### B · The voice note: the wave first, the words follow (decided 2026-10-26, N194; amended the same day, N199)

The prototype: <https://claude.ai/artifact/Wfr7i2RYR7ubYHTRqS6cYe> (version 4).

1. A tap on the mic records at once, and the person's own orange "# " note
   appears at the bottom of the thread with a small wave of their voice,
   drawn on the phone from the mic's level, so it shows at once that it
   hears. The [shared composer](feedback-walk-and-chat.md#shared-composer-n667) displays the timer and discard
   in the middle and Stop on the right. Stop sends the note. Life-goal
   voice answers use the same slots, and a written draft remains in the
   field when the mic is idle.
2. The words follow the wave well under a second behind the voice and
   replace the stretch of wave they cover, as they are said. The phone
   streams the voice to the transcription provider with a short-lived key
   the backend issues under the processing-authorization permit; nothing
   streamed is kept. The phrase still being heard is lighter until its
   whole has been heard. Where the stream cannot open, the words come as
   before, a phrase at a time, about 2 to 4 seconds behind (the path:
   Vercel, Railway, the permit, Whisper) (N199, N396).
3. On send, the note stays where it is: the wave the words have not reached
   shimmers while Will's typing dots show. When the backend has kept it,
   the hesitations fade out with a line through them, and the kept note
   takes its place: the backend's transcription of the whole recording,
   cleaned as before, with a small tick under it, and "Noted." (N199).
4. Only delete throws a note away. Leaving the app, or the Lounge, keeps
   what was said and sends it. What is recorded is written to the phone
   every few seconds, so the note survives the app being closed at any
   moment. A note that cannot leave the phone waits there under a small
   clock and goes the next time the app is open with a connection, once
   (the app names each note, and the backend keeps a name once). It goes
   only under the person who said it (N562): another person signed in on
   the same phone neither sees nor sends it, and a sign-in never deletes
   it. A note saved before notes named their owner goes only under a
   sign-in that began before it was said, and otherwise waits, with no
   expiry. A refusal that can change keeps it until the sign-in, the
   Accept or the Yes: a sign-in run out (401), a policy update to accept
   (403), the notebook's Yes not given (409). Only no audio (400), no
   notebook (404), too long (413) and no words heard (422) throw it away.
5. A tap on one's own voice note opens its words in the message box, with
   close on the left and send on the right, to fix a word. Send replaces the
   note's words in the thread and in the notebook. Will does not answer
   again.
6. The live words are a preview: every second and a half, the last few
   seconds go to the same transcription provider under the
   processing-authorization path, and nothing of them is kept.
7. Only the notebook's notes. The life goals lens's small mic records as
   before.
8. "#" is one note (N253). Typing "#" in the message box offers one option,
   "# note"; tapped, the box keeps "# " to write on. Every typed message that
   starts with "#" is one note, kept and answered "Noted.", the same as a note
   said with the small mic; a leading "#note" is read as "#". The Life
   Panel's old tags (#mistake, #observation, #win, #add, #edit) are gone from
   the box and, for a notebook user, are notes too.

### K · Words on screen (all signed)

- **How it begins and the security disclaimer (A5, N411, signed
  2026-11-03):** "🎙 Tap the mic any time and say what's on your mind. It
  helps you catch negative thinking and self-sabotage. One privacy rule
  first:"; the three lines "Nothing fragile: health, family, money,
  address.", "We look for patterns, not secrets. Fewer clues, less for
  hackers.", "📓 For journalling try paper notebook 😉"; "Do you understand
  the rules and want this feature on?", "Yes", "Not now", "Noted."; the short
  line "🔒 Security disclaimer ›". Was (N195, never built): the three bubbles
  on the jitters, and "Your notes are private. Only you and Will read them.
  Keep a voice notebook?".

- **The Sunday note (L; approved with the lock, 2026-10-26, N158):** "We
  spotted a pattern!"; "Not now"; "Investigate"; "Sunday note"; "What one of
  those was it?"; "Add a new bug"; "Name the new bug"; "Add"; "Back"; "Did
  you have a principle in place already?"; "None yet"; "Reflections: what do
  you take from this?"; "Next"; "Skip"; "Will suggests a new principle:";
  "Accept"; "Edit"; "Add principle"; "Noted. Added to your principles.";
  "Noted."; "Close". The four 👾 bug names are the founder's own form
  (2026-10-20).
- **Life goals (M; approved with the build, 2026-10-26, N172):** every line
  quoted in M1 to M14, as drawn on the prototype (version 7); the space
  names 🏡 Personal life, 💼 Career, 🌍 The greater good; the ladder's labels
  LIFE GOAL, A WANT, HELD KNOWINGLY, GIVING UP, IN TEN YEARS, IN THREE
  YEARS, IN A YEAR, THIS QUARTER, NEXT QUARTER, TALK GOAL, THIS WEEK, "from
  your practice", "changed {date}", "Earlier:"; the field's "Say it or type
  it"; "Type instead". With N183 (M16): "📓 Use your notebook!"; "Keep the
  details in your own notebook, the paper one. Here we keep only the base.";
  with N185 (M12): the label WHEN THEY CLASH, "{space} wins", "You decide
  each time"; with N186 (M13): "The quarter ended on {date}."; with N197
  (M15): "History", "Hide history", "Set on {date}", "＋ Add a goal";
  "That's the base. Now go and live it. Come back for a short recap.". With N170: "Nothing stands out in your notes from the last
  seven days yet."; "There are no # notes from the last seven days yet."
- **"#" is one note (B8, N253):** "# note", the founder's words. The Life
  Panel's first-run page (N258): "The way in is the chat you already use.
  Start a message with # note, or tap the small mic, and it is kept as a note
  for you and Will. On Sunday, when your notes show a pattern, Will asks what
  you take from it and suggests a principle." in place of its two paragraphs
  on the old tags. The empty Principles page (N263): "No principles yet.",
  without its sentence on #mistake.
- **The companions and your why (N, P, Q; signed 2026-10-29, N258):** every
  word as drawn on the prototype, version 3
  (<https://claude.ai/artifact/1hfLf8mCif8pgC1X1Z6caJ>), with its marks: 💪 a
  strength; 🚪 🔍 🎁 📨 the sales steps; 🔥 🔭 🤝 your why, vision and how you
  treat people.
- **The walk quotes your notebook (R; signed 2026-10-29, N268):** "That's
  your 💪 {strength} again." (N258); "That's the voice of your 🔭 vision.";
  "You talked about the part that's yours. That's where your effort goes.";
  "From your notebook. Only you and Will see this."; "Not here"; "Noted. Your
  notebook stays out of the walk."; on the Life Panel's Your data page, "Your
  notebook in the Feedback walk", "After a good try, Will may quote one of
  your notes. Only you and Will see it.", and under its switch "Off since you
  tapped "Not here". Your walks stay as they are today. Turn it on to see
  Will's quotes again after a good try." or "On. Will may quote one note
  after a good try, at most once per Take."
- **The voice note (B; approved with the prototype, 2026-10-26, N194,
  N199):** no new words on screen; "Noted." as before; the wave, the tick,
  the clock. Read by screen readers only: "Fix this note", "Close", "Kept",
  "Waiting to send".

- **The dump screen (T; signed 2026-11-04, N506, N507):** "Say it.", "Tap
  anywhere", "Listening", "Tap to stop", "Kept", "Tap to say more", "Double
  tap to close"; in Settings "Open to the dump screen" and "First thing when
  you open the app." (N522 item 3; was "…, at most once an hour."); the
  first time, A5's words above.

### L · The Sunday note (backend `services/sunday_note.py`; locked 2026-10-26, N158)

The prototype is the design: <https://claude.ai/artifact/Bt2YEZLKhu9fLTA1deWTvo> (§5). Built 2026-10-26: the lens is `SundayLens.tsx`, every question and answer a row of the one thread written by the backend (`/v2/notebook/sunday/<id>`, `/answer`).

- **L1** On Sunday by itself, and whenever asked (N170). On Sunday from 6 pm
  in the speaker's time zone, once, Will brings L2 by itself when the last
  seven days of # notes show a pattern; with none, nothing is sent, and not
  when a case was already shown in those seven days. Never on another day
  by itself. Asked on any day, in any words: Will goes by the meaning ("do
  you see a pattern?", "what keeps tripping me up?", "sunday note",
  "#sunday"), not by set phrases. The
  case comes only from the # notes of the last seven days, not the calendar
  week, so asking on a Monday still reads Thursday and Saturday (N170) (the
  voice notebook's small mic and typed "#" notes); the talk goal and the
  principles held are context, never evidence; Takes, the Lounge thread and
  Will's note on the speaker never reach it. With nothing to find, Will says
  so in one grey bubble and never invents a case (N170): "Nothing stands out
  in your notes from the last seven days yet."; with no # note in those
  seven days, "There are no # notes from the last seven days yet." The
  message box stays; on Sunday, by itself, it never says this (founder
  2026-10-26: "Takes are separate from this"; N170 on
  <https://claude.ai/artifact/M5GWxvbNPRbkEjoL2ivZxB>, then "keep it
  sunday", which replaced N158's "If not asked, no answer from Will").
- **L2** In the Lounge: two grey bubbles in the chat's font, "We spotted a
  pattern!" and the case in one sentence. The message box gives way to
  Not now | Investigate (`SymmetricPair`, as the WhatsApp ask); answered,
  the box comes back. Not now lands as the speaker's bubble, then "Noted.".
- **L3** Investigate opens the lens (B2): full screen, the bar "‹ Sunday
  note ›" and ✕, the thread growing by taps (B5, B7), no message box. The
  case is never shown twice.
- **L4** "What one of those was it?": the dock holds 👾 Too much pleasure,
  👾 Blind spots, 👾 Hubris and 👾 Wishful thinking as the judgement's tall
  full-width answers (C8), then "Add a new bug" with a + on the right, which
  opens a field ("Name the new bug", Add, Back). A chosen answer fills
  black, holds 0.28 s and lands as the speaker's orange bubble (J5).
- **L5** "Did you have a principle in place already?": only the two held
  principles most likely to apply (⚜️), then "None yet". No "why" question.
- **L6** "Reflections: what do you take from this?": a field, Next once
  there are words, and Skip. Will never writes the reflection.
- **L7** "Will suggests a new principle:", then "⚜️ {principle}" in its own
  bubble. The dock: Accept (black), Edit (outline), Not now (link). Edit
  opens a field with the words, Add principle and Back. Accept or Add
  principle puts it among the active Life Panel principles (propose, never
  commit), and the reply is "Noted. Added to your principles."; Not now,
  "Noted.". Then Close.
- **L8** One thread (B1): the lens and the Lounge show the same rows. The
  "We spotted a pattern!" bubble carries › and the orange outline while it
  waits, and opens the lens again where it stands (B10). Old | New is gone
  (founder 2026-10-26: the user could not tell what it asked); a case
  written before still answers it.

### M · Life goals (backend `services/life_goals.py`; decided 2026-10-26, N172)

The prototype is the design: <https://claude.ai/artifact/HaWehtwfg1jzJvGeGM1c24> (§5, version 7). Ring 5 and up (`life_goals`, N212), in the Lounge and its lens; never on the recording screens, never shown to a coach. Private like the notebook. No number about the speaker (Never 1): horizons and dates are the speaker's own.

- **M1** When it is asked. Once, right after the first # note's "Noted."
  (voice or typed): two grey bubbles, "One more thing: your life goals." and
  "One goal today. Say or type your answers.", with Not now | Start in
  place of the message box (as L2). Not now lands as the speaker's bubble,
  then "Noted."; Will asks once more after the next # note; a second Not now
  and it waits for the speaker to ask.
- **M2** Asked in the speaker's own words, any day ("#goals", "can I add
  another goal?", "I want a goal for my health"): Will goes by the meaning;
  "Of course, you can add a new goal anytime. Let's do it." and the lens
  opens by itself, because they asked. "#goals" with goals kept opens the
  ladders (M10): "Your goals." and the spaces in one line.
- **M3** The lens (L3's frame, the bar "‹ Life goals ›"), one goal per
  sitting. "Which matters most right now?": 🏡 Personal life, 💼 Career, 🌍
  The greater good as tall answers (L4's), each marked "· has a goal" when
  it holds one. A space may hold more than one goal; a space with a goal
  shows it ("{space} already has a goal:") and asks "Keep both, or let the
  new one replace it?" (Keep both · Replace it; the old one stays in its
  history). When the ask named what they want, Will places it first: "That
  sounds like {space}." (Yes, {space} · Another space).
- **M4** Three open questions, said with the small mic or typed, each with
  Skip: "What do you truly want most {in your career}?", "What will
  actually fulfil you?", "What fits your nature and strengths?". When the
  ask already said what they want, Will quotes it instead of the first:
  "You said: “…”". All three skipped: "I have nothing of yours to draft
  from yet. Let's do this another time." and Close; Will never invents a
  goal.
- **M5** Will's draft, only from their words, quoting them: "Will's draft,
  from your words:", the goal, "From: “…” · “…”". Accept · Edit (a field
  with the words, "Keep this goal").
- **M6** "Is this what you want in the long run, or something you want
  now?" (🎯 The long run · ⏳ Something I want now). A want: "What would
  having it give you?", then "Then the goal may be under it:", the redraft
  quoting the answer, and "“{want}” stays beside it, as a want you hold
  knowingly." Accept · Edit.
- **M7** "Is it ambitious enough?" (🚀 Yes · ⬆️ Not yet). Not yet: "Make it
  bigger:" and a field with the goal, "Keep this goal".
- **M8** "What will you give up for it?" Said or typed, or Skip.
- **M9** "By when?" (🌱 1 year · 🌿 3 years · 🌳 10 years · ♾️ A lifetime),
  a date on the ladder. Will works back one step per screen, each aimed at
  the step above: 3 years asks the year ("For it to be true by {date}, where
  must it be by {date}?"); 10 years asks three years, then the year; a
  lifetime asks ten years ("It's a lifetime goal. Where must it be by
  {date}?"), then the year; 1 year asks none. Then the quarter: "Then what
  must be true by {quarter's last day}, {n} weeks from now, to be on track
  for “{step}”?" (without a step above: "What must be true by …?"). With
  less than four weeks left in the quarter, "This quarter is nearly over, so
  let's aim at the next one." and the next quarter's last day.
- **M10** The ladder, one bubble per goal: the space, then LIFE GOAL · by
  {date}, A WANT, HELD KNOWINGLY, GIVING UP, IN TEN YEARS, IN THREE YEARS,
  IN A YEAR (each · by {date}), THIS QUARTER or NEXT QUARTER · by {date};
  under the goal the talk serves (career unless the speaker moves it), TALK
  GOAL and THIS WEEK · from your practice; then WHEN THEY CLASH, one row per
  goal it clashes with (M12). A skipped step is left out. Then
  "Noted. Your {space} goal is set." and Close; the Lounge keeps the thread
  and the bubble opens the lens again (L8).
- **M11** Changing a step: "#goals" or the › on a ladder bubble opens "Tap
  the step that is wrong." and the ladder, each step a row with ›; This week
  has none (it comes from the practice). A tap: "Now: {step}", "What should
  it say?", a field, "Keep the change", Back. The talk goal says first "This
  is your setup answer too. Changing it here changes it there." and changes
  it there. A changed step asks once about the next one down: "Does “…”
  still get you there?" (✅ Yes, it still fits · ✏️ Change it too). Then
  "Noted. Changed on {date}." and the ladder with "· changed {date}" and
  "Earlier: …". Done; "All still right" leaves it. Every version is kept,
  dated.
- **M12** A second goal whose give-up pulls against another goal (N185):
  before the new goal is set, Will checks once per pair, from their words
  only, names both in one bubble and asks "When they clash, which wins?"
  ({emoji} {space} · {emoji} {space} · ⚖️ I decide each time; when both
  goals share a space, each is named by its first words); "Noted. On both
  ladders: when they clash, {space} wins." (or "you decide each time.").
  Both ladders get the step WHEN THEY CLASH: "{emoji} {space} wins" or "You
  decide each time". It changes by tapping, like any step (M11), with the
  same three answers; the earlier answer is kept with its date.
- **M13** The quarter comes back on its last day, once per goal with a
  quarter step, in the Lounge: "The quarter ends today." and "{emoji} {step}.
  Did it move?" with Not now | Start. No clock (N186): they are waiting the
  first time the Lounge opens that day; opened later, "The quarter ended on
  {date}." in place of the first. The lens: the ladder, "Did it move?"
  (🎯 It got there · ↗️ It moved · ⏸️ It stalled), never a score; moved or
  stalled: "What got in the way?", then, only when some match, "Your notes
  said it too:" and their own # notes quoted with their dates; "What would
  move it forward by {next quarter's last day}?"; the ladder; "Noted.".
- **M14** A # note that sounds like a change: Will asks once in the Lounge,
  quoting it: "Change {emoji} this quarter to “…”?" and "Now: …. From your
  note: “…”", Not now | Change; Change: "Noted. {emoji} This quarter is now
  “…”. “…” stays in its history." and the ladder. Never a change by itself.
  The new words and the quote are found word for word in the note, else
  nothing is asked; asked once per note; only the quarter step, "this
  quarter only is fine" (N191;
  prototype version 9, scene 5).
- **M15** Kept in the Life Panel's store as its top layer, above the three
  bets; every version dated. Will reads the ladders and their dated changes
  before it chats and before the Sunday note. On the Goals screen (N197,
  prototype <https://claude.ai/artifact/BeKgTGi1KXvF5ruvMEiA33>): "Life
  goals" above "Three bets, in order.", one ladder per set goal, each step a
  row with › that opens the lens over the panel on that step; under each
  ladder "Set on {date}" and History / Hide history, every version newest
  first with its date and the quarter's answers in words; under the ladders
  "＋ Add a goal". Before the first goal, nothing new.
- **M16** The base, not the details (backend N180, N183). The first time the
  lens opens (no goal yet, no draft), before the space: "📓 Use your
  notebook!" and "Keep the details in your own notebook, the paper one. Here
  we keep only the base." When a goal is set, after "Noted. Your … goal is
  set.": "That's the base. Now go and live it. Come back for a short recap."
  (in the lens and in the Lounge). The voice notebook stays for short #
  notes for Will; the long personal writing goes in the paper notebook.

### N · Strengths (Linear WIL-112; decided 2026-10-28, N241)

Ring 5 and up, through its own row on the rings page (N241 item 7). Private
like the notebook; never on the recording screens, never shown to a coach.
The words on screen are signed on the prototype (N258).

- **N1** Kept in the Life Panel: a pill of its own, Strengths, right after
  Principles (N258).
- **N2** Will suggests a strength only when a positive trait shows in #
  notes on two different days; the life goals answer "What fits your nature
  and strengths?" (M4) counts as one note. Once, in the Lounge, quoting both
  notes; the speaker accepts, edits or says Not now (propose, never commit,
  as L7). Will never invents a strength.
- **N3** A later # note that shows a kept strength at work: Will says so
  once and keeps the note under that strength, so each strength gathers its
  own examples from daily life.
- **N4** Before a talk: in the Lounge, the first time it opens on the day
  before a talk date (the plan's deadline, or a date a # note names; N258),
  Will brings back one kept strength, quoting the note it came from. With no
  date, no reminder.
- **N5** Will never says a strength did not show. Only the speaker archives
  one, and it stays in the history.

### O · What is in your control (Linear WIL-113; decided 2026-10-28, N241)

How Will talks, not a screen; its own row on the rings page, at ring 5.

- **O1** When a # note or a chat message worries about something out of the
  speaker's hands (the hotel, the audience, the slot), Will goes by the
  meaning, once per worry: it names what is out of their hands, names what
  is theirs, and ends on one thing they control now.
- **O2** Will's guide (constants and variables, the Stoic grounding, the
  hotel example, the tips) is the Claude Doc
  <https://claude.ai/artifact/EL8NpV6kPKdcEb2rjYc9Fj>, signed 2026-10-29
  (N258); it goes into Will's instructions word for word.
- **O3** What a speaker leaves any chat with Will holding: one thing they
  control.

### P · The sales framing (Linear WIL-114; decided 2026-10-28, N241)

How Will talks, with no charts (Never 1); its own row on the rings page, at
ring 5. It points at the sale's process, never at the person.

- **P1** Will knows someone sells from their own notes (calls, deals,
  clients, a lost sale). No setup question.
- **P2** On a sales note, Will asks which step it stalled at (the opening,
  discovery, the offer, the follow-up) and names one change to that step,
  never "you were…".
- **P3** On Sunday, when the week's pattern is a sales one, the Sunday note
  offers the sale's steps in place of the four bugs (L4), then the
  reflection (L6) and a principle about the process (L7). L is locked
  (N158): the change is drawn on the prototype, signed (N258).
- **P4** Done when it has been tried with salespeople on ring 5 and reads as
  support, not judgement (§3).

### Q · Your why, every day (decided 2026-10-29, N255)

Ring 5 and up, through its own row on the rings page. Private like the
notebook; never on the recording screens, never shown to a coach. The words
on screen are signed on the prototype (N258); the three lines sit at the top
of the Life Panel's Goals screen, above Life goals.

- **Q1** Three lines of the person's own: their why (why they do this), their
  vision (what they see when it works) and how they want to treat others.
- **Q2** A short sitting in the lens, as life goals (M3, M4): three open
  questions, said with the small mic or typed, each with Skip. Will drafts
  each line only from their words, quoting them; Accept or Edit. All three
  skipped: nothing is drafted (as M4). Never invented.
- **Q3** Offered once, the next time the Lounge opens after the first life
  goal's "That's the base" (M16), with Not now | Start in place of the
  message box (as M1). A second Not now and it waits for them to ask, in any
  words.
- **Q4** Every day, the first time the Lounge opens that day, the why waits
  as a grey bubble in their own words, with one question under it about
  where it will show today. No clock, nothing counts the days, nothing waits
  for an answer; they answer with a # note or not at all.
- **Q5** The vision and how they treat others are kept beside the why in the
  Life Panel, open any time; Will reads all three before it chats.
- **Q6** Changing one is as a goal's step (M11): the line in the Life Panel or
  the › on the daily bubble, "Now: …", a field, Keep the change; dated, the
  earlier words kept in its history.

### R · The walk quotes your notebook (decided 2026-10-29, N268)

The prototype: <https://claude.ai/artifact/Jt2XrfdifpU2A41rbZed8D> (version
2, placement B). Ring 5 and up, through its own row `walk_quotes` (set at
ring 5 by its migration), and only with the notebook kept. Private like the
notebook; never shown to a coach, never in the coach's queue or the coach
panel; never on the Ideal Text.

- **R1** Where. In the Feedback walk, on a corrected moment's Clearer
  version, after a try that is a Good job: one bubble under the praise line.
  Never before the rewrite, never between the offer and its question (the
  walk's C5). The rewrite rules do not change.
- **R2** What. The signed line and the speaker's own words, word for word,
  with their date: a kept 💪 strength and a note it gathered (N), "That's
  your 💪 {strength} again."; the 🔭 vision (Q1), "That's the voice of your
  🔭 vision."; or a # note naming what is theirs (O), "You talked about the
  part that's yours. That's where your effort goes."
- **R3** When. Only when the sentence doubted the speaker, played the idea
  down or leaned on something out of their hands, and the words answer it.
  Will picks which, or none; it never writes them. At most one per Take.
- **R4** Never in the way. It is asked while the speaker practises and
  shown only when it is ready; the walk never waits for it.
- **R5** Not here. The first quote ever shown carries "From your notebook.
  Only you and Will see this." and "Not here". Not here lands as the
  speaker's bubble, then "Noted. Your notebook stays out of the walk.", and
  keeps the notebook out of every later walk until the speaker turns it back
  on in the Life Panel's Your data page.
- **R6** A walk played again shows the quote it showed, read only.

### S · The walk reads what you noted (decided 2026-11-02, N326)

The prototype: <https://claude.ai/artifact/KvAiek4DrxgbpDudcBFJNQ> (the
founder: "Go with your picks on all four"). Its rules are the walk's H1
([feedback-walk-and-chat.md](feedback-walk-and-chat.md)); this is what it
reads of this feature.

- **S1** What. Only what the speaker noted themselves: their principles
  (with the Life Panel's yes), kept strengths (N), life goals (M), Your why
  (Q) and # notes from the last 60 days, the window of R (with the
  notebook's yes), each only where its own ring row and consent already
  reach them. Never Will's private note; variables and constants (O) are
  kept nowhere, so they are not read.
- **S2** Who. Its own ring row, `walk_inner_context`, at ring 6: the founder
  first, widened later. No row is off for everyone.
- **S3** What it does. One verbal read per Take weighs which moment the
  walk fixes and gives its Clearer version a short line on what matters to
  the speaker. How long the walk waits for it ("ready" never does, N350
  item 2) and the rule against repeating the notes are the walk's H1
  ([feedback-walk-and-chat.md](feedback-walk-and-chat.md)).
- **S4** Never shown. No line on screen says a note was used, and nothing
  of it reaches the plan, the coach panel, the coach's queue or a Take's
  summary (Never 1, Never 2).

### T · The dump screen (decided 2026-11-04, N506, N507)

The prototypes: <https://claude.ai/artifact/RY5gT9bg8xSpGvKiLVScsW>,
<https://claude.ai/artifact/Mwm8temUQSdoGp763TULct> and
<https://claude.ai/artifact/CBtfMKH7QUvJUbQ6Sf5Db4>.

- **T1 · One screen that only listens; the notebook's way in (N507 item 1).**
  The whole screen listens: tap anywhere to start, tap to stop and keep,
  double tap to close. What is said is a voice note (B): the same recorder,
  outbox and upload, the same "Noted." in Will's chat. The mic and the "#"
  note in the chat stay stopped (N483 item 7).
- **T2 · The taps (N506 item 2).** A tap acts at once. A second tap within
  0.3 s and 60 px is a double tap: it undoes the first tap and closes, so a
  start under 0.3 s is thrown away and a double tap while talking stops,
  keeps and closes. Ignored: the first 0.5 s after the screen appears, a
  palm, two fingers, a tap that moved. × , a swipe down and Escape close.
  "Double tap to close" shows for the first three dumps. Closing: a double
  haptic tick, then "Kept" over the chat.
- **T3 · The first time (N507 item 1).** Before it first listens, A5's
  introduction once, on the screen: Yes is the notebook's consent; Not now
  closes it and turns the switch off. That Yes writes "Yes" and "Noted." in
  Will's chat and asks nothing more (N514); a Yes in the chat still gets
  "What's on your mind today?".
- **T4 · When it opens (N506 item 4, N507 item 2, N522).** Only when "Open
  to the dump screen" is on in Settings (Data & consent; off by default;
  kept on the device), only on a plain open of /chat, never from a link to
  a Take, a walk or an Ideal Text; then on every open and every coming back
  to the app, online or offline, with no hourly limit (N522). Will's chat is underneath, untouched (Never 3). No menu line.
  Never first while anything is open over the chat (N540 item 2): not over a
  recording, the processing wait, the Ideal Text, the walk or any other
  screen or sheet; it waits for the next open or coming back to the app,
  not for that screen to close.
  A pull down that starts on the top bar of the chat list or Will's chat
  opens it at any time (N517): the three-dot mark follows the finger, a
  release past 90 px opens it, no words. A pull in the thread still scrolls.
- **T5 · Who has it (N507 item 3).** Ring rows `dump_screen` and
  `voice_notebook`, both at ring 2 (backend migration 0511).
- **T6 · The iPhone app (N506 item 5, N540 item 1).** The dump screen is
  the iPhone app's only (N540): in a browser, the website and the website
  saved to a home screen alike, it never opens, not first and not by the
  pull, and Data & consent shows no "Open to the dump screen". The notebook
  itself is unchanged everywhere. The capture screen becomes native there;
  the web owns the switch. Until then the app shows this web screen.

---

## 2. In flight

One line per piece of work: `item · what it is · the rules it touches ·
where it stands · PR`. The session doing it fills its line in its PR and
deletes the line when the work is merged (the change goes to §6).

- T6 · the native capture screen in the iPhone app · N506 item 5, N507 · the web's side ships here (the app hears the switch, "kept", a tapped notification closes it); the native screen waits in FE #1251 for the founder's build · FE #1251

## 3. Still open

- Who gets it beyond ring 5: the founder widens the `voice_notebook` and
  `life_goals` rings further (N212).
- The sales framing tried with salespeople on ring 5 (P4).
- Linear: WIL-112, WIL-113 and WIL-114 get these lines as sub-issues once
  the Linear connector is signed in.

## 4. Where it lives

- The voice notebook: backend `services/voice_notebook.py`,
  `routes/v2/voice_notebook.py`; frontend `src/components/willab/useVoiceNote*`,
  `src/services/api/voiceNotebook.ts`, `src/app/api/v2/notebook/`; written
  as it is said (B): `src/lib/willab/liveNoteWords.ts` and the phone's
  outbox `src/lib/willab/voiceNoteOutbox.ts`.
- The Sunday note: backend `services/sunday_note.py`; frontend
  `src/app/api/v2/notebook/sunday/`.
- What is in your control and the sales framing (O, P): backend
  `services/in_control.py` (Will's signed guide, word for word, in `GUIDE`)
  and `services/sales_framing.py`, after a note's "Noted."; frontend the
  offer `sales_step` (`SalesSteps` in `useVoiceNotebook.tsx`) and
  `src/app/api/v2/notebook/sales-step/`.
- Your why and strengths (Q, N): backend `services/your_why.py`,
  `routes/v2/your_why.py`, `services/strengths.py`, `routes/v2/strengths.py`;
  frontend `src/components/willab/LoungeYourWhy.tsx`,
  `src/components/willab/LoungeStrengths.tsx`, `src/services/api/yourWhy.ts`,
  `src/services/api/lifeStrengths.ts`, `src/app/api/v2/your-why/`,
  `src/app/api/v2/strengths/`, and the Life Panel's
  `src/app/panel/strengths/`.
- The walk quotes your notebook (R): backend `services/walk_quote.py`,
  `routes/v2/walk_quote.py`; frontend
  `src/components/willab/walk/useWalkQuote.ts` (drawn in
  `WalkPractiseScreens.tsx`), `src/services/api/walkQuote.ts`,
  `src/app/api/v2/walk-quote/`, and the Life Panel's switch
  `src/components/life/WalkQuoteSetting.tsx` on `src/app/panel/data/`.
- Life goals: backend `services/life_goals.py`, `routes/v2/life_goals.py`;
  frontend `src/components/willab/LoungeLifeGoals.tsx`,
  `src/lib/willab/lifeGoals.ts`, `src/services/api/lifeGoals.ts`,
  `src/app/api/v2/life-goals/`.
- What the walk reads (S): backend `services/inner_context.py` and
  `services/verbal_read.py`; nothing in the frontend.
- The principles: frontend `src/app/panel/principles/`, in the Life Panel
  ([`docs/life-panel-spec.md`](../life-panel-spec.md)).
- How Will learns from all of it: backend
  [`docs/WILL-LEARNING-PLAN.md`](https://github.com/wilplus/backend-cursor/blob/main/docs/WILL-LEARNING-PLAN.md).

- The dump screen (T): frontend `src/components/willab/DumpScreen.tsx`,
  `DumpScreenHost.tsx` (on /chat), `src/lib/willab/dumpScreen.ts` (its
  rules and words), the Settings row `src/components/account/DumpScreenCard.tsx`.

## 5. Prototypes

- The security disclaimer <https://claude.ai/artifact/5X4M3cnSBxX8YcuKFEFY3a>
  (N411, 2026-11-03).
- The walk reads what you noted <https://claude.ai/artifact/KvAiek4DrxgbpDudcBFJNQ>
  (N290, N326, 2026-11-02).
- The walk quotes your notebook <https://claude.ai/artifact/Jt2XrfdifpU2A41rbZed8D>
  (N268, version 2, placement B, 2026-10-29).
- The companions, drawn for signing: strengths, what is in your control, the
  sales framing and your why <https://claude.ai/artifact/1hfLf8mCif8pgC1X1Z6caJ>
  (N241, N255; version 3, 2026-10-29). Signed 2026-10-29 (N258).
- The voice note <https://claude.ai/artifact/Wfr7i2RYR7ubYHTRqS6cYe> (N194,
  2026-10-26; version 4, the wave first and the words follow, N199).
- The Sunday note as a lens <https://claude.ai/artifact/Bt2YEZLKhu9fLTA1deWTvo>
  (N158, 2026-10-26); asking for it
  <https://claude.ai/artifact/M5GWxvbNPRbkEjoL2ivZxB> (N170, 2026-10-26).
- Life goals <https://claude.ai/artifact/HaWehtwfg1jzJvGeGM1c24> (N172,
  version 7, 2026-10-26; version 9 adds scene 5 as built for M14, N191).

## 6. Changes

- 2026-11-25 · N700 · Principles and Will are no longer sections of one thread: each is one of the speaker's own chats in the flat list, made only for a person who has written there, holding what was written there before.
- 2026-11-24 · N691 item 5 · Strengths, life goals, your why and the Sunday note run in the chat: their bubbles at the end of the thread, their taps in the composer's place; their own screens stay only on the Life Panel's pages.
- 2026-11-23 · N667 · The notebook capture and life-goal questions use the shared composer.

One line each, newest first: `date · N · what changed · PR`.

- 2026-11-17 · founder-approved visual feedback · the "We spotted a pattern!" entry uses the normal chat-bubble shape; the Sunday-note lens shows the shared centered loader immediately, keeps its existing bottom interaction bar mounted, and uses one scroll region so the last option remains reachable on desktop and mobile; wording, step semantics, selection and persistence stay unchanged · FE (this PR)

- 2026-11-09 · N562 · B4: whose note it is, what becomes of a note saved before notes named their owner, and which refusals keep a note, built in FE #1312, are the founder's decision now and written into B4. Was: only the line below, citing N194 · BE (N562, #1821), FE (this PR)
- 2026-11-09 · N194 item 3 · B4, T1: a note left on the phone (the dump screen's and the notebook's) goes only under the person who said it: each note is kept with whose it is, and another person signed in on the same phone neither sees nor sends it; it stays there for its owner and is never deleted on a sign-in. A note left before this names nobody: it goes only under a sign-in that began before it was said (then no one else can have been signed in since), and otherwise waits. A refusal that can change keeps the note on the phone: a sign-in run out (401), a policy update to accept (403), the notebook's Yes not given (409); it goes after the next sign-in or the Accept. Only no audio (400), no notebook (404), too long (413) and no words heard (422) throw it away. A note counts as kept on the phone once its write is complete. No new words on screen. Was: every note waiting went under whoever was signed in, and any refusal but 429 threw it away · FE (this PR)
- 2026-11-06 · N540 · T4, T6: the dump screen is the iPhone app's only: in a browser it never opens (not first, not by the pull) and Data & consent hides its switch; in the app it never opens first while anything is open over the chat (a recording, the wait, the Ideal Text, the walk, any sheet) and waits for the next open. Was: built on the web for every device (N506, N507), opening first over whatever was on screen (N522) · BE N540 (#1797), FE (this PR)
- 2026-11-05 · N506 item 5 · T6: when the iPhone app's native dump screen has sent a dump, Will's chat reads the thread at once, so "Noted." shows without waiting. Was: it showed at the chat's next reload · FE (this PR)
- 2026-11-05 · N522 · T4: the dump screen opens first on every open and every coming back to the app, online or offline. Was: at most once an hour. The Settings line is now "First thing when you open the app." (signed, N522 item 3) · BE #1765, FE (this PR)
- 2026-11-05 · N517 · T4: the pull opens the dump screen at once: the notebook is read when the chat opens, not when the pull is let go. Was: a round trip to the server between letting go and the screen · FE (this PR)
- 2026-11-05 · N506 item 3 · T6: a read that fails (no network, a failed request) no longer tells the iPhone app the dump screen is off; the app keeps what it last heard, so offline it still opens and keeps what is said. Was: one failed read switched it off until the next good load · FE (this PR)
- 2026-11-05 · N517 · T4: a pull down from the top bar of the chat list or Will's chat opens the dump screen, dots only, no words; and the web's side of T6: in the iPhone app the web tells the native screen the switch (ring row, the notebook's Yes, "Open to the dump screen") and shows "Kept" when it closes; nothing changes in an app without it · BE #1757, FE (this PR)
- 2026-11-04 · N514 · T3: a Yes given on the dump screen writes "Yes" and "Noted." in Will's chat, without "What's on your mind today?" · BE #1753, FE (this PR)
- 2026-11-04 · N506, N507 · T: the dump screen, built on the web: one screen that only listens, tap, tap, double tap; the notebook's way in, with A5's introduction the first time; "Open to the dump screen" in Settings, off by default; ring 2 · BE #1743, #1745, #1746, FE (this PR)
- 2026-11-04 · N483 item 7 · A0: the note rests: no mic and no "#" in Will's chat, so no new # notes; no introduction from the Takes and no "Keep a voice notebook?" (`useVoiceNotebook.tsx`; the client calls `askNotebook` and `introFromTakes` and their BFF routes `notebook/ask` and `notebook/intro` are gone). Kept notes stay; notes left on the phone still go · BE N483 (#1718), FE (this PR)
- 2026-11-03 · N411 item 5 · A5: before any note, the introduction opens with a strength Will spots in the last three Takes' summaries, on the first Lounge open after the third, once; after Not now, again after three more Takes; after Yes, never · BE (the code), FE (this PR)
- 2026-11-03 · N411 · A5, K: the security disclaimer: the mic line and three grey privacy lines above the new ask ("Do you understand the rules and want this feature on?"); the short line "🔒 Security disclaimer ›" under every spotted message and every fifth # note that names someone, a tap shows the three lines; the first spotted message from the Takes is not built yet. Was: N195's three bubbles (never built) and the ask "Your notes are private… Keep a voice notebook?" · BE #1634 (the decision), BE (the code), FE (this PR)
- 2026-11-03 · N396 · B2: the words stream, well under a second behind the voice, with a short-lived key the backend issues under the permit; the pieces stay as the fallback; no new words on screen. Was: 2 to 4 seconds behind, every piece sent through Vercel and Railway to Whisper · BE (backend PR), FE (this PR)
- 2026-11-02 · N350 item 2 · S3: the verbal read waits after the Take is flipped ready, before the walk's marks are baked, so "ready" never waits for it; the rule is the walk's H1. Was: "the Take waits for it" · docs (this PR)
- 2026-11-02 · — · S3: the wait for the verbal read and the rule against repeating the notes are the walk's H1 only; S3 points there. No rule changes · docs (this PR)
- 2026-11-02 · N326 · A3, S: the walk's pick and its Clearer version read what the speaker noted themselves (principles, kept strengths, life goals, Your why, # notes of the last 60 days), each where its own ring row and consent reach, behind the ring row `walk_inner_context` at ring 6; never shown, never to a coach; Will's private note is not read. Was: the walk never read or showed them except R's quote (N182 item 3) · BE N326 (the decision, the code), FE (this PR)
- 2026-11-02 · N314 · B1 (the notebook's note) and the life goals lens's words: they record with the one recording bar, the trash then the walk's strip with Stop inside it; Stop sends. Was: delete, the running time in a pill, a send · FE (this PR)
- 2026-10-30 · — · the small mic answers at the tap, as WhatsApp's does: a light buzz (Android's vibration, the iPhone's switch haptic) and the recording bar at once, while the phone opens the mic; trash or send in that moment records nothing, no mic permission puts the mic back; no new words · FE (this PR)
- 2026-10-29 · N268 · R, built: after a Good job on a Clearer version, the walk may quote the speaker's own kept words (a strength, the vision, a # note naming what is theirs), at most one per Take, with "Not here" the first time, a setting turned back on in the Life Panel's Your data page; A3 makes room for it; ring row `walk_quotes` at ring 5 by its migration · BE #1495 (the decision), BE (the code), FE (this PR)
- 2026-10-29 · N264 · the rows `in_control` and `sales_framing` set at ring 5 by migration 0499 (its outside review: "Safe to merge"), in place of the founder making them on the rings page: Will's answer to a worry (O) and the sales steps (P) are on at ring 5 · BE #1490, #1491, FE (this PR)
- 2026-10-29 · N263 · the empty Principles page says "No principles yet."; what stopped: its sentence "The first one arrives when you send a case with #mistake." · BE #1490, FE (this PR)
- 2026-10-29 · N241, N255 · built: N, strengths (the two-day suggestion from # notes and the life goals answer, the lens, "That's your 💪 … again.", the Life Panel's Strengths pill for the ring row, the strength the day before a talk), and Q, your why (the ask after the first goal, the sitting, the daily why with its › to change a line, the three lines on the Goals screen); the migration had its outside review ("Safe to merge"); on at ring 5 · BE #1485, FE #1081
- 2026-10-29 · N241 · built: O, Will's answer to a worry, under a # note's "Noted.", on once the founder makes the `in_control` row; P, the sales framing: "Which step did it stall at?" with the four steps and one change, and a sales week's Sunday note asks "Which step was it?" in place of the bugs, on once the founder makes the `sales_framing` row · BE #1481, #1482, #1484, FE #1077, #1079
- 2026-10-29 · N258 · the companions' prototype (version 3) and Will's guide are signed, with the choices as drawn (Strengths its own pill, 💪, the talk reminder on the first open the day before, 🚪 🔍 🎁 📨, 🔥 🔭 🤝 at the top of Goals); the Life Panel's first-run page says "# note" in place of the old tags · BE #1480, FE (this PR)
- 2026-10-29 · N255 · Q: your why, every day: a short sitting for the why, the vision and how to treat others, in their own words; the why waits in the Lounge the first time it opens each day; its tasks in §2 · BE #1477, FE (this PR)
- 2026-10-28 · N253 · B8: "#" in the message box offers only "# note", and every typed "#" message is one note, as the small mic's; what stopped: the Life Panel's tag list in the box and, for a notebook user, its tags routing from the chat (#mistake to a case, #observation to the strategy check, #win, #add, #edit) · BE #1471, #1472, FE (this PR)
- 2026-10-28 · N243 · A6: the principles wait while a speaker is onboarded (from the plan's first question to a new speaker's first Take; while the plan's questions are asked for a speaker who already has Takes): the mic and the asks in the Lounge, the Sunday note's evening, the quarter's ask and the chat's answers as the notebook, the Sunday note or life goals; was: nothing held them back · BE #1456, #1460, FE (this PR)
- 2026-10-28 · N241 · three companions beside the principles, decided from Linear's WIL-112, WIL-113 and WIL-114: strengths (N), what is in your control (O) and the sales framing (P); their tasks in §2 · BE #1454, FE (this PR)
- 2026-10-27 · N212 · the principles open to ring 5: the `voice_notebook` and `life_goals` rows at ring 5, set by the founder on the CEO panel's rings settings; was ring 6, the founder only (N182) · BE #1409, FE (this PR)
- 2026-10-26 · N199 · B1–B3: the wave of the voice shows at once and the words follow it a phrase at a time, 2 to 4 seconds behind; after send the unwritten wave shimmers, then the hesitations fade and the kept note lands; was: the words appear as they are said, with a cursor · BE #1379, FE #1009
- 2026-10-26 · N172 · built (M10, the last piece): THIS WEEK on the career ladder is this week's level from the plan (the plan's G5, backend #1386), a plain row with no ›, in the lens, on the Goals screen and in Will's prompt; nothing while no plan runs · BE #1390, FE (this PR)
- 2026-10-26 · N158, N170 · built (L): the Sunday note as a lens; only the # notes of the last seven days; on Sunday from 6 pm by itself only when they show a pattern, and whenever asked in any words; "We spotted a pattern!" and the case with Not now | Investigate; the lens asks the bug, the principle held, the reflection and Will's new principle (Accept, Edit, Not now); the bubble's › reopens it where it stands. What stopped: the long case form, Old | New and its "Add principle" footer · BE #1382, FE (this PR)
- 2026-10-26 · N197 · built (M15): the ladders on the Life Panel's Goals screen, above the three bets; a tapped step opens the lens over the panel on that step; History lists every version, dated; "＋ Add a goal"; nothing before the first goal (`LifeGoalsLadders.tsx`) · BE #1371, #1373, FE (this PR)
- 2026-10-26 · N194 · built (B): the voice note is written as it is said, settles on send with a tick and "Noted.", is kept when the app is left (the phone's outbox, sent once by its name), waits under a clock without a connection, and a tap on it fixes its words; the life goals mic is unchanged · BE (backend PR), FE (this PR)
- 2026-10-26 · N195 · A5: the first tap on the mic, before the notebook's question, says why it exists in three bubbles (the jitters, a place for your goals, a goal you can steer by); was: the question alone · BE #1369, FE #1008
- 2026-10-26 · N191 · built (M14): under a # note's "Noted.", a note that says a goal's quarter step should be different is asked about once, quoting it, the new words only from the note; Change writes it with the earlier words kept and shows the ladder, Not now changes nothing · BE #1359, #1361, FE (this PR)
- 2026-10-26 · N186 · built (M13): no clock; the first time the Lounge opens on the quarter's last day (or later, "The quarter ended on {date}."), "Did it move?" with Not now | Start; the lens asks how it went in words, what got in the way, quotes their own notes only when some match, and sets the next quarter's step with the earlier one kept · BE #1354, #1356, FE (this PR)
- 2026-10-26 · N185 · built (M12): before a new goal is set, Will checks once per pair whether it pulls against a kept goal, from their words only, and asks "When they clash, which wins?"; the answer is the step WHEN THEY CLASH on both ladders, changed by tapping with the earlier answer kept · BE #1351, #1353, FE (this PR)
- 2026-10-26 · N180, N183 · built (M16): "📓 Use your notebook!" and the paper-notebook line the first time the lens opens; "That's the base. Now go and live it. Come back for a short recap." when a goal is set; the voice notebook stays for short # notes · BE (this change), FE (this PR)
- 2026-10-26 · N182 · this page: the principles, the Sunday note and life goals are their own feature, ring 6, apart from the speaking coach; L and M moved here from the walk's page with their letters, words, in-flight lines and prototypes · BE #1344, FE #993
- 2026-10-26 · N172 · built (M1–M11): the ask after a # note with Not now | Start; "#goals" or an ask in your own words opens the lens; one goal per sitting, the open questions said with the small mic or typed, Will's draft quoting only your words, goal or want, ambitious, give up, the horizon worked back to the quarter with the four-week rule, the ladder in the Lounge with its ›, a step changed with its earlier words kept; the lens is the walk's frame (`LoungeLifeGoals.tsx`); the pair shows above the message box, as the notebook's and the WhatsApp ask's do · BE #1335, FE (this PR)
- 2026-10-26 · N172 · life goals decided (M): asked once after the first # note and once more after the next, or whenever asked; one goal per sitting in a lens; drafted only from the speaker's words; goal or want; a horizon and the steps worked back to the quarter, with the four-week rule; the ladder; changing a step with its history; kept in the Life Panel · —
- 2026-10-26 · N170 · the Sunday note (L1): on Sunday from 6 pm by itself when the last seven days of # notes show a pattern, and whenever asked, in any wording, understood by meaning; asked with nothing to find, one line saying so; was only when asked, by "sunday note", "#sunday" or "case of the week", read from the calendar week, with Will answering as usual when there was nothing · —
- 2026-10-26 · N158 · the Sunday note locked as a lens (L): only when asked, only from # notes, two bubbles and Not now | Investigate in the Lounge, the bug, the principle, the reflection and the new principle one step at a time in the lens, Accept or Edit; was the whole form in one bubble every Sunday at 6 pm, read from the Takes and the chat, with Old | New · —
