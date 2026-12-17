# The AI version of your voice in practice

> **Label: In force** · one of the rules, read in N95's order. Every doc and its label: [the master doc](https://github.com/wilplus/backend-cursor/blob/main/README.md) (N106).

One page for the AI version of the speaker's voice: the AI clip in the voice Exercise, its bubble in the Lounge, its card on Data & consent and the backend rules that make it. Started 2026-10-21 (backend N107) from the founder lock it replaces, backend
[`FOUNDER-LOCK-ai-voice-practice-2026-10-12.md`](https://github.com/wilplus/backend-cursor/blob/main/docs/FOUNDER-LOCK-ai-voice-practice-2026-10-12.md), which stays as history and is no
longer edited. It works like [`feedback-walk-and-chat.md`](feedback-walk-and-chat.md): §1 is the present, a
change is a line, and the design-lock check refuses a change to a file in `scripts/flow-pages.txt` without
this page.

§1 holds the lock as it stood on 2026-10-21, word for word, so every signed word stays as it was signed. Its
amendments follow its first text, and a later amendment wins over an earlier part. Paths in §1 are in the
backend repo unless they start with `src/`. Rewriting §1 in the present tense is open (§3).

The walk's page (C6, C7, H2) says how the clip sits in the walk; where it and this page differ on the walk, the walk's page wins.

---

## 1. The rules

**Founder calibration · AI → Training.** The founder labels an exact moment in an owned Take before seeing measured cues. GPT‑6.2 Sol and Astra are available through the app’s OpenAI project. The app’s Whisper transcribes a fresh retry. The founder can confirm the words and hear an ElevenLabs emphasis example in their authorized voice. Human labels, interventions and target values are stored as private notes tied to the moment. The current picker reads its live configuration as before.

`LOCKED 2026-10-12 · flow yes · UI yes · words yes · backend rules yes`

Locked by the founder on 2026-10-12 (chat: "D1: Approved", "all ok, L2:
Here's how you could say it."), from two clickable prototypes:

- the walk with the AI voice: <https://claude.ai/artifact/G8Am3fR3f3SzAdTkwyUGKZ>
  (version 8), copy in `docs/design/ai-voice-practice-2026-10-12.html`;
- the Data & consent card: <https://claude.ai/artifact/1AUfoqBtZThxVbQKz1BTih>
  (version 2), copy in `docs/design/ai-voice-settings-2026-10-12.html`.

Plain-words plan with the founder's answers:
<https://claude.ai/artifact/RYMPxAqSyHinRStymsGwFr>. Decisions log N71.

It adds one step to [`FOUNDER-LOCK-moment-feedback-chat-2026-10-12.md`](https://github.com/wilplus/backend-cursor/blob/51c67077c3bb09d5a22211f55d9d122919b9983f/docs/FOUNDER-LOCK-moment-feedback-chat-2026-10-12.md)
(section 2, steps 4 and 5) and one card to the Data & consent page
([`FOUNDER-LOCK-consent-screens-2026-10-07.md`](https://github.com/wilplus/backend-cursor/blob/main/docs/FOUNDER-LOCK-consent-screens-2026-10-07.md)). Everything else in those
locks stays as it is. Where this file and those disagree on the AI step or
the card, this file wins.

### 1. What it is

When the speaker practises the voice Exercise sentence and the try is not
yet better, the app plays **that same sentence, in an AI version of the
speaker's own voice, said a little better**, then the speaker tries again.

- **Same words.** The clip says exactly the words the speaker said in that
  sentence. Only the delivery changes: a little slower (pace), one pause
  before the target phrase (pause), or the target phrase standing out
  (stress).
- **Only the voice Exercise.** Never with praise (green moments, "Good
  job") and never with the Clearer version. Those lanes never call the
  voice provider.
- **What it trains.** The before/after of each practice feeds the future
  exercise picker. The AI clip itself is never a label and never enters a
  training set (L3).

### 2. The flow

1. **Exercise screen.**
   - The library video fits **exactly** (its main target was detected on
     this sentence) **and** targets the same problem the severity picker
     chose → the locked Exercise: the video and its instruction.
   - Otherwise → the AI clip takes the video's place: L2, the clip, L3.
2. **The try** (the locked recorder). The machine checks it (willfidence
   Δ ≥ +0.05, as locked).
   *Amended 2026-10-28 (founder, the Claude Code chat: "fix the doc wording to say voice score"): the check is on the voice score, Δ ≥ +0.05 over the original clip (`after_practice.GOOD_JOB_MARGIN`, N84), not willfidence; as built, no rule changes.*
3. **Better** → the locked "Good job". No AI clip.
4. **Not yet** → in place of the signed encouragement, one app bubble:
   - the first AI clip after a try: L4, the clip, L3;
   - every later one: L5, the clip.
   Then the locked "Practise again" and "Skip".
5. **At most 3 AI clips per exercise**, the Exercise screen's one included.
   The locked 3-try limit and the move-on line stay.

### 3. How it looks

- One grey app bubble with the grey profile picture, as every app message.
- **Audio only.** The label L1 and the one player; never the words.
- **Never plays by itself.** The speaker taps play.
- The lens and the chat show the same bubble (one thread, stored once).
- When a Take reply carries an AI example, its player sits inside the reply
  bubble alongside the supplied instruction. The cited original recording
  accompanies it when the coach explicitly wants the speaker to hear that
  moment (N694).
- A corrective chat reply can serve an AI example for the next delivery cue
  after a confirmed improvement (N693). Its playback is tied to the exact
  recorded retry. The reply shows the cue and words to say, and the shared
  chat mic highlights when that retry's example is playable.
- No question, no consent screen and no recording task inside the walk.
- When the clip fails its check, the provider is down, the limits are
  reached, or the AI voice is off: no bubble; the screen is the locked one.
  In the One thing walk's fix the tip stays, in words, with the exercise's
  video when one is served (N370, [`feedback-walk-and-chat.md`](feedback-walk-and-chat.md) C4).

### 4. The AI voice

- **Made from Take 1**, in the background, from its cleanest speech (about
  two minutes). Made **once** per speaker and reused; never one per
  session. If Take 1 is too short or too noisy, none is made, and the next
  Take tries again.
- **Agreed by using the app.** It is part of the Terms (L12) and the
  Privacy Policy (L13), on from the start. The founder chose this over a
  separate tick (D3a, D3b). Counsel reviews it before launch. It is built
  for every speaker and always on (founder 2026-10-12: "build it as for
  everyone", "it is always enabled"): it works whenever the ElevenLabs key
  is set; `AI_VOICE_ENABLED=0` is only an emergency off.
- **Data & consent card** (on for everyone): L6, L7, Delete (L8, confirm
  L9). Delete removes the voice at ElevenLabs and here, with every clip made
  from it, and stops new clips. Off: L10 and Turn on (L11), which makes it
  again from the next Take.

### 5. Backend rules

```
voice Exercise only     willfidence: the lowest sentence, voice weaker (S ≤ W), as locked
problem                 severity per problem (pace, pause, stress), each 0–1, against the
                        speaker's own baseline; the highest wins if ≥ 0.4, else no exercise
video or AI clip        exercise fit = exact AND main target = the chosen problem → video
when it is made         only in this lane: when Practise is tapped (video fits), or when
                        the Exercise screen opens (no video fits); one clip per exercise,
                        reused for every appearance; a clip that fails its check
                        is made ONCE MORE with a new seed, never a third time,
                        and a failed clip is simply not shown (founder
                        2026-10-21, N93; it was one generation, 2026-10-12)
what is sent            the speaker's own transcript of the sentence, with the delivery
                        controls Eleven v4 supports; no unrestricted prompt
checked before shown    decodes, not clipped, sane length and silence, the words kept
                        (re-transcribed with the existing Whisper), and the change really
                        there; failed → never shown
measured after          the next try on the chosen problem only: improved, similar,
                        worsened or inconclusive; stored, never shown
limits                  per speaker per day, per app per day, and the month's credits
                        (warning at 28,000, hard stop at 38,000 of 40,000)
```

Every provider call goes through the processing-authorization path, as
CLAUDE.md requires. Deleting the account also deletes the AI voice.

### 6. Words signed on 2026-10-12

| # | Where | Words |
|---|---|---|
| L1 | label on every AI clip | AI version of your voice |
| L2 | Exercise screen, no video fits | Here's how you could say it. |
| L3 | after L2, and after L4 | Now try saying it like that. |
| L4 | the first "not yet" | That was good. But what if you said it more like this? |
| L5 | every later "not yet" | Not yet. Listen to how you sound and how you might sound. Keep calm and try again. |
| L6 | card title | AI version of your voice |
| L7 | card, on | Made from your first Take to create your practice examples. Only you hear it. |
| L8 | card button, on | Delete |
| L9 | card confirm | Delete your AI voice? We delete it at ElevenLabs and here, with every example made from it, and we stop making examples. Your own recordings stay. |
| L10 | card, off | Off. Turn it on and we'll make it from your next Take. |
| L11 | card button, off | Turn on |
| L12 | Terms, "What the service does" (for counsel) | WillpowerLab makes an AI version of your voice from your recordings, to create practice examples that only you hear. ElevenLabs, a voice AI company, builds it for us. You can turn it off and delete it at any time in Data & consent. |
| L13 | Privacy §5, replacing "OpenAI is the only AI provider…" (for counsel) | OpenAI and ElevenLabs are the AI providers that receive your audio or your transcript: OpenAI to transcribe it and write your feedback, ElevenLabs to make the AI version of your voice. |

### Decided after the lock (2026-10-15)

- **When it is made (founder 2026-10-15, option B: "start it the moment
  you know it will be needed").** The clip no longer waits for the
  Exercise screen. The first moment the backend knows which moment carries
  the voice exercise is the end of the bake (the Manager's stored feedback
  block). Right there the practice for that moment is opened server-side,
  exactly as the walk would open it (its exercise when one is offered,
  else the moment's own words), and the clip's job starts in the bake's
  lane. The walk's own ask when the Exercise screen opens or Practise is
  tapped stays as the fallback and finds the clip already made or on its
  way. Everything else in section 5 stands: one clip per exercise, one
  generation, checked before shown, the same limits and the same permits.
- A voice still being made from Take 1 when the clip is asked for is
  waited for (a short, bounded retry) instead of waiting for the next ask.

### Decided after the lock (2026-10-16, WIL-82)

**Not only how to say it but why.** The founder (Linear WIL-82, and the
six answers in the Claude Code session of 2026-10-16): under the player,
in the same grey bubble, one sentence says what the speaker's own numbers
showed, what this version does differently and why that sounds less flat
and more engaging to the listener. It is there every time the clip
appears, on the Exercise screen and on every "not yet", in the walk and in
the Lounge chat alike; no second bubble, nothing new stored in the thread.

- **Four signed sentences**, filled in by the server from the stored
  selection: the problem the picker measured against the speaker's own
  usual delivery (pace, pause, stress), or the default when nothing reached
  the line. No model writes them; no number is in them (AC-9).
- **Every claim comes from the data.** "You said this faster than you
  usually do" is only said when the picker measured it; the default clip
  (stress on the main point, nothing measured) says "Nothing was off here"
  instead. The sentence is only sent with a clip that passed its check, so
  the change it names was really heard.
- **The speaker's target words may be quoted** (L15, L16, L17): the two to
  four words cut from their own transcript that the clip pauses before or
  makes stand out, never the whole sentence. This amends section 3, "never
  the words", by exactly that much.
- The pace sentence names no words. A clip still on its way or one that
  failed its check says nothing, as before.

| # | Where | Words |
|---|---|---|
| L14 | under the player, pace | You said this faster than you usually do. This version is a little slower. Slower gives the listener time to take each thought in, so it is easier to follow. |
| L15 | under the player, pause | You ran straight into “‹the phrase›”. This version stops for a moment before it. The pause makes the listener wait for what comes next, so it lands. |
| L16 | under the player, stress | You said this flatter than you usually do. This version makes “‹the phrase›” stand out, said a little stronger. One point that stands out gives the sentence a shape, so it is less flat and keeps the listener with you. |
| L17 | under the player, the default clip (nothing reached the line) | Nothing was off here. This version just makes “‹the phrase›” stand out a little more, so the point lands and the sentence has a shape. |

### Decided after the lock (2026-10-18, fillers)

**A fourth problem: fillers.** The founder (Linear "Evaluate retaining
filler words in transcripts", and the answers in the Claude Code session of
2026-10-18): the transcript stays clean, as locked on 2026-07-20 (the
hesitations are removed silently, the Ideal Text screen does not change).
The speaker learns about their fillers in one place, the AI clip.

- **The picker** measures fillers against the speaker's own usual delivery
  on this Take, the same way it measures pace, pause and stress: hesitations
  per 100 words above their own median (`AI_VOICE_FILLER_GAP_PER_100` more
  is the line). The hesitations are exactly the closed list the transcript
  fence removes ("um", "uh", "erm", "hmm", ...), never "like", "so" or
  "right".
- **The clip** says the speaker's own sentence with those tokens left out
  and nothing else changed. This amends section 1, "same words", by exactly
  that much: the words the clip says are the words the Ideal Text shows. The
  check hears the clip and refuses it if one hesitation is heard.
- **One signed sentence**, L18, under the player, every time the fillers
  clip appears. No number, no words quoted.
- **Measured after**: the next try on fillers only, from its own transcript
  (hesitations per 100 words, against the same line as the pick): improved,
  similar, worsened or inconclusive. Stored, never shown. The admin Take
  view shows the problem practised, the outcome and, for fillers, the rate
  before and after; that is the awareness test, read after ten speakers.
- **Uploaded Takes** have no AI voice, so they get no clip and no sentence;
  nothing else changes for them.
- Section 5's problem list reads `pace, pause, stress, fillers`; migration
  0475 widens the stored exercise accordingly.

| # | Where | Words |
|---|---|---|
| L18 | under the player, fillers | You said this with a few ums and uhs. This version says it without them. Without them each thought comes out whole, so it sounds sure and is easier to follow. |

Founder-Approved: Artur, Claude Code session 2026-10-18 ("you have my OK to
the previous one", on the task text that carried L18).

### Decided after the lock (2026-10-18, words first)

**The clearer version's voice.** The founder (Claude Code session,
2026-10-18, "ok, push to prod" on
<https://claude.ai/artifact/Ut2SqvHCoJ1hvH8dp17yQe>) amends section 1's
"Only the voice Exercise. Never ... with the Clearer version": after a
clearer-version try that is not yet better, the AI clip says the words the
speaker accepted (or their own after "Keep my words"), the same bubble, the
same lines L1 to L5 and L14 to L18, at most three per exercise. A try that
sounds better gets the Good job and no clip. The clip is asked when the
practise of the clearer words starts, never prewarmed at the bake: until the
speaker accepts, the words are not chosen. Praise still never gets a clip.

### Decided after the lock (2026-10-23, N120, the coach's voice)

**One short bubble.** The founder (Claude Code session, 2026-10-23: "as a
coach I would use here more friendly language and make it shorter focused on
one only thing without the general assessment"; "say it stronger; or lean on
this sentence"; every line signed in the chat) amends section 2's Exercise
screen and "not yet": the AI clip comes in one bubble, a one-word opener
("Nice." / "Close." / "Good."), one tip for the problem the clip fixes ending
", like this:", the clip, then "Your turn." (the Exercise screen) or "Try
again." (a try not yet better). In the One thing walk's fix there is no
"Your turn.": the "Try it" under the clip says it (N379 item 3, the walk's
page C4). The tip quotes the speaker's own phrase where
the problem has one. L3, L4, L5 and L14 to L18 are no longer said in the walk;
L1 stays as the clip's label. The tips, signed:

| Problem | Tips (one shown, rotating) |
|---|---|
| stress | Say “‹the phrase›” stronger · Lean on “‹the phrase›” · Push “‹the phrase›” a little more |
| pause | Pause before “‹the phrase›” · Take a breath before “‹the phrase›” · Let “‹the phrase›” wait a beat |
| pace | Slow it down a little · Take your time · A bit slower |
| fillers | Say it without the ums · Straight through, no ums · Drop the ums |
| nothing off (the default clip) | Lean on “‹the phrase›” · Give “‹the phrase›” more weight · Say “‹the phrase›” a little stronger |

The Take's most confident moment keeps its own line in place of the opener
(the walk's page, C2).

### Decided after the lock (2026-10-23, N122, confident moments)

**Praise gets a clip.** The founder (Claude Code session, 2026-10-23: "do we
practice the confident moments? I think yes we should!") amends section 1's
"Never with praise" and the 2026-10-18 "Praise still never gets a clip": a
praised moment is practised too, with the same short bubble of N120, the clip
of its own sentence a little stronger, up to three tries; a Good job ends it.
With no clip (it failed its check, the provider is down, a limit is reached,
no AI voice yet) there is no practise and the praise stands on its own. Up to
two more clips a Take, inside the same limits (section 5). The server names
the clip's problem and phrase (`problem`, `phrase`); the app picks the signed
tip.

### Decided after the lock (2026-10-30, N289, the weakest moment)

**The clip is for the weakest moment only.** The founder (Claude Code chat,
2026-10-30: "the praise clips just get the praise ... the moments that need
to be improved, get the AI [clip]"; "the third moment, the weakest one, is
where we display the AI audio") reverses N122 above: a praise gets no clip
again. The weakest moment gets it, after its clip, Line A and the strongest
moment's clip played again (the walk's page, C4). A Take baked before 30
October that the server marked `confident_practice` keeps its praise's clip.

### Decided after the lock (2026-10-23, N123, said fresh)

Replaced by N338 item 2 (2026-11-02, the signed words stay): the bubble's
opener, tip and closer are the signed lines, each bank rotating, never the
same line twice in a row (the walk's page, K); nothing is said fresh. The tip
always quotes the speaker's phrase where its problem has one. The clip's label
L1 "AI version of your voice" is never varied. Was (N123, withdrawn by N338
item 2): the opener, tip and closer said fresh around their signed lines,
checked, the signed line the fallback.

### Decided after the lock (2026-10-26, N188, the limits)

Each speaker gets at most 3 new clips a day and 20 a calendar month; it was
10 a day, with no monthly limit. No new voice is made while the plan's voice
slots are full, counted from the voices the app has made (Starter has 10).
Over a limit the walk shows the video or nothing, as when a clip fails, and
the Take is never held. This amends section 5's limits line; the month's
credit stop is unchanged.

### Decided after the lock (2026-11-03, N425, the walk's one fix)

**The clip only where the voice shows the problem.** The founder (Claude
Code chat, 2026-11-03, after "the wrong AI audio for the wrong fragment":
"go for A, B and C"): the One thing walk's AI clip goes only to a moment
whose own clip shows a problem it can teach (pace, pause, stress as a
flatter loudness range, fillers, against the speaker's own usual on this
Take, at the line the clip already uses), and it teaches the strongest of
these, never the runner-up (the walk's page, C4 and H1). With none, the
walk's fix is not the AI clip: no default clip, so the "nothing off" tips
are no longer said in the walk's one fix. This amends "always a
better version to copy" (2026-10-15, A) for that clip alone: the Clearer
version's example clip still has the default, and on a plan the week's
level still picks its problem (G7).

### Training

- **2026-12-17** · The admin AI tab is removed. The menu has no AI row, and `/admin/ai` does not open. Recordings, Upload, Trembling?, Fragment, Label and Rewrite are not on that screen. `/api/v2/admin/ai-page` is not served. Labels already stored stay. The speaker chat is unchanged.

- **2026-12-14 · Review shortcut** · ⌘ Enter activates the current enabled confirmation in the admin review. This includes Accept or Save edit, Confirm fragment, All marked or No tremble here, Confirm label after selection, Use coaching, Use rephrase and Next on writer cards. It never picks a first judgment, a cause, Reject or Skip. Enter alone inserts a new line in text.

- **2026-12-14 · Fragment review** · Save the first Yes or No before revealing any range. Back from the first question leaves an unanswered moment untouched. No saves and advances immediately. Phrase timings give editable suggestions only. They do not measure tremble. Accept, trim, reject or skip each one and mark missing fragments on the waveform. A checkmark confirms a new manual selection locally. The spinner indicates a pending request. Without timings, select by hand. Keep each fragment’s cause independent. Once the server confirms the cause, fetch the picker’s coaching or rephrase for the exact fragment. Keep its original wording separate from the correction. A missing draft leaves room for a manual note or Skip. Reload resumes the confirmed fragment. No sample cards appear in real reviews. Within one moment, fragments with the same cause, intervention type and final wording automatically share an intervention. Editing one differently separates it. Each keeps its own draft and timestamps. Tapping Hard word confirms it immediately. Breath/pause and searching use Confirm label. Save the range, cause and previous decisions before showing the draft. Reopen the moment to resume. Can’t tell keeps the range and skips the writer. Unconfirmed edits stay in this tab. The last decision saves the full set together and supersedes the unfinished version. The first listen and suggestion decisions stay distinct from final answers. Finishing the last fragment advances without a preview or a Next button. Reopen saved fragments from the audio row. Tapping the waveform selects a fragment and dragging marks a new one. Each review screen has Back and at most two forward actions. Nothing is sent to speakers or training. Moment Skip wins over all fragments and unfinished drafts. Skipping a suggested range or a draft only applies to that item.

- **2026-12-13 · N806** · On Yes, select the range and its cause. + Fragment keeps the choice locally and opens another range. Edit or remove individual choices before Confirm label. One save keeps all the fragment IDs, times and causes together. Rewrite visits them in playback order. No and Skip apply to the entire moment. Saving never shares a comment. A skipped passage is excluded anywhere it appears within that Take.

- **2026-12-13 · N804** · Skip on Trembling? saves a private exclusion before advancing and counts the review once. A failed save stays on the moment. The reviewer can reopen it and answer Yes or No. Leaving without answering makes no change.

- **2026-12-12 · N798** · After trimming, choose breath/pause, hard word, searching or can't tell. No choice is preselected and the prediction stays hidden. Confirm label saves the fragment and answer before Rewrite. A failed save keeps the selection for retry. Can't tell advances without cards. Leaving Rewrite keeps the label.

- **2026-12-12** · Opening a recording shows a spinner and uses the existing session token when available, with cookie fallback. Reopening the same row while it loads shares one request. If the request fails, click again to retry.

- **2026-12-12** · On a returning device the menu can use the current founder queue request to recheck access. A missing or failed request falls back to the regular admin check. Recordings are never cached.

- **2026-12-14** · Dragging before the first Yes sends the exact range with the answer. The server keeps both before any suggestion. Yes without a selection keeps guided review. Removing all fragments returns to the question. Only an explicit No saves steady delivery. A saved review still needs separate checks for tremble training.

- **2026-12-12** · In the AI review, click the waveform to play from that point. Drag to select a slice, then choose Yes to adjust it in Fragment. Play previews the selection. Confirm fragment carries those bounds to the label and writer cards.

- **2026-12-14** · Choosing a file on the AI page keeps it local. Choose a new speaker by name or alias or select an existing one by name and short ID. Check the file and speaker, then Upload or Cancel. Matching names never merge speakers. The same speaker ID keeps the same corpus split. Choosing a speaker grants no training rights.

- **2026-12-12** · Upload shows the filename and a spinner while sending and processing. A receipt moves the file to processing. The ready recording replaces its status automatically. Failures appear beside the list. There is no progress bar.

- **2026-12-10** · `/admin/ai` opens on the recordings. Internal is a Take from the app. External is an upload, and Upload adds one. The page reads real recordings and keeps the answers. Opening a row lists the moment picker's trembling moments. Choosing a moment opens Trembling?, then Fragment, then Label. No keeps a no. Skip originally kept nothing. N804 supersedes this behavior. There is no progress bar. The title AI is gone. Waiting Room, Library, Experiments, Evals and Chat stay gone.

- **2026-12-10 · N782** · After Confirm label, the writer cards come one at a time. Breath/pause is Coaching, then Rephrase, then Praise. Hard word starts at Easier word. A typed word opens Rephrase (the sentence with that word), then Coaching ("Say it slower, every sound clear."), then Praise. none opens Coaching, then Praise. Searching is Coaching ("Start with 'growth'."), then a short Rephrase, then Praise. Unclear has no card. The headings are Coaching, Rephrase, Praise, and Easier word. The words sit in the box. They save as you type, and on Next. Edited shows once a change is saved. Next is the only button on the card. Next with no edit keeps no pair. The lines are admin-only placeholders the founder approved, until the pairs are kept. The step is titled Rewrite (N783).

- **N778 (2026-12-09)** · `/admin/ai` keeps its page shell and the title AI. Waiting Room, Library, Experiments, Evals and Chat are gone, and so is `?tab=`. The backend routes those tabs called stay. Was: the founder workbench (N731).

- **N731 (2026-12-01)** · The founder workbench opens from **AI** at the developer site's `/admin/ai`. Waiting Room and Library use the same authorized recordings, blind observations and approved reviews. App Takes is available under Experiments. Evals separates the reports on served Picker decisions from comparisons of completed, versioned runs with matching case sets. Comparison files are read locally by the browser.

- **N736 (2026-12-01)** · In **Waiting Room → Real Takes**, save an independent observation on the selected words. The review then opens the Picker’s proposal with coaching text, the practice line, the retry instruction and one exercise. The draft note fills Retry instruction. Delivery guidance is for separate coach text. On an older unapproved proposal the editor leaves Delivery guidance blank if it repeats the retry instruction. Edit any of those fields, switch the axis, preview it with the local microphone, or choose no exercise. Changing the exercise, target direction, or pause boundary clears the retry instruction and delivery aim. Write both for the new target before accepting or generating an audio example. Supported changes to an exact clip can play in a generated preview. For changed wording, the coach can record the example. **Accept in Library** saves the exact accepted version and its audio when available. **Reject proposal** saves the reason in the review history. The original proposal stays visible in the review. Speaker outcomes remain a separate source of evidence.
- **Real Take audit follow-up (founder approved 2026-12-04)** · From Chat or Waiting Room, choose the first and last word and answer **Your judgment** before the Picker appears. In the saved review, answer **Right spot?**, **Right exercise?**, and **Right note?** with **Yes**, **Changed**, or **Skip**. **Skip** keeps the saved example available in Library and leaves that part out of the training download. Refreshing the selected Library example reopens its saved passage. **Strength** and **Nothing needed** use **No exercise**. When you check **I checked the whole recording** and accept the review, its unmarked candidate windows can supply leave-alone examples. Chat previews the same reviewed rows that **Download JSONL** returns, including the speaker code and split.
- **Review a whole Take in Chat (founder approved 2026-12-05)** · Open a processed Take and play its timed passages one at a time in recording order. Every passage starts with an empty judgment. Saving the observation advances to the next passage. Reopening the Take resumes at the first unsaved passage. **Saved reviews** opens a previous observation and its proposal for discussion or approval. The word selector, including **Choose a fragment** in Chat, starts with the first unsaved passage, or the opening passage once all are reviewed. The coach can narrow or extend it before saving.
- **N742 (2026-12-02)** · After the observation, the local preview uses the available speaker reference to place the target and change the width of the band for the selected exercise and direction. It compares estimated speaking rate, pause share, relative pitch variation or the ending’s relative level. A missing cue uses the general preview for its axis. The mic stays local and the visual guide shows no measurements as numbers.
- **N743 (2026-12-02)** · Use compatible three-second measurements for the local guide and its saved voice-note reference. The cadence measure counts acoustic peaks per second. Pause share uses gaps of at least 200 ms. Pitch and ending loudness are measured on the same voiced window in both paths. A missing or incompatible reference opens the general guide.

- **N740 (2026-12-02)** · The developer **Waiting Room** shows eligible Real Takes from chat, with **Takes reviewed** and **Takes to review**. A Take counts after its first saved judgment other than **Unsure**. Each exact reviewed fragment counts once toward the first Picker collection target of 200. Training also needs a held-out test set. **Experiments → Recorded examples** opens Act it examples and the record and import actions.
- **N766 (2026-12-05)** · Open a Take in Chat from the Waiting Room or **Review a Take**. The first pass opens each aligned passage in order with an empty judgment. Use **Choose a fragment** to add exact words before the last judgment. Chat then opens **Needs feedback** and **Strength** drafts in order. Review the spot, edit the draft text and applicable exercise, and audition or record how the passage should sound. The coach audio uses the shared recording bar. If there is no exercise, use a short coach video when needed. **Accept in Library** provides a link to the saved example and continues in Chat. **Preview training data** at the end shows the whole Take’s usable rows.
- **Demonstration comparison (2026-12-08)** · Reuse the original from Chat. Show the editable direction while Voxtral prepares audio for eligible passages. ElevenLabs runs on request. **Run all six** compares the same direction and coach recording with both providers. If the recording fails its check, keep the two written previews available and report the failed clips in their original slots. Reveal the labels after rating, flagging or skipping the playable clips. Ratings stay in the comparison, outside Library approval and the training export.
- **First-pass note (2026-12-08)** · A judgment is enough to save a guided passage. **Needs feedback** and **Strength** allow a listening note when the coach has one.
- **First coach pilot** · After the guided blind pass, **Reject proposal** records the reason and advances to the next coaching package. **Preview training data** identifies the pilot and partial exports. The download includes a manifest with the first-pass judgments and skips or rejections alongside the usable examples.

The founder's **My Chat → AI** is the Training panel (N704): no chat, no Experiments, one question per screen, for the two things the app learns.

1. **Which one needs feedback?** Up to three clips of one recording play, A, B and C. Tap **This one** on the clip that most needs feedback, or **None needs it**. This trains the moment picker.
2. **What should it get?** The chosen clip plays again. Pick one or more of **Sniper**, **AI Audio**, **Rephrase**, **Coach video**, or **Nothing** alone, then **Continue**. This trains the intervention picker.
3. **Shape the fix** (N705). **Sniper**: play the clip faster or slower with its pitch kept, tap between words where a pause goes, **Keep**. **Rephrase**: the app's better wording for the clip, **Accept** or edit it and **Keep**. **AI Audio** (N706): **Record it the right way**, and the line comes back in your own voice copy with your timing and emphasis; **Say it again** or **Keep**. On a corpus clip, a stranger's voice, AI Audio is kept with no AI version. Coach video is kept as it is. Then the next three clips come.

4. **Waiting room and Library** (N722) replace Act it and the Corpus tab. **App Takes**, **Waiting room**, and **Library** share one navigation row. **Errors** and **Praises** filter both lists. **Record a moment** asks error or praise, then a name, then a recording or an imported file. Both moment recording and **Record a better take** use the conversational chat mic and composer. **Next** advances the setup. A saved moment returns to its Errors or Praises list in the Waiting room. The moment appears when its words are ready, and the row checks again for its VV suite. The composer shows when the mic starts, counts elapsed time, and shows the finished recording for replay or discard before saving. A row shows Recorded, VV suite off or VV suite active, and Accepted. **Measure** retries a missing suite. **Open** shows **Before** and **After**. **Accept** keeps the exact After after it has played (N723). **Rewrite the text** changes the suggested line. **Tell the voice how** guides ElevenLabs Voice Changer with the requested pace, pitch, energy or pauses while keeping the spoken words. **Record a better take** keeps a linked human recording under **Better take**. The Library plays the retained After and any better take, and **Remove** hides a moment without deleting it. Pairs that already exist are already accepted. App Takes still ask which clip needs feedback.

4b. **Act it** (N708, N709, N711), now the recording inside Record a moment. The original form used the label **Tense (high arousal, negative)** (N708). Under N733, this is a historical label. Audible activation can inform the Picker. Threat and challenge are grounded in the speaker’s account of the demands and available resources. Positive or negative valence has no role in Picker matching, coaching decisions, or checking a reframe. **What kind of mistake?**: a name used before, or **Your own name**, and the language (PL, EN). **Record the mistake**, or **Import audio** of one already recorded, listen, **Record again** or **Keep**. While it is recording, the chat's recording bar shows how long it has been going, and the take stops at three minutes; its stop keeps the take and its trash drops it. **Keep** still sends it. A longer recording is cut into moments. **This one** keeps the moment that best fits the mistake; one moment needs no pick. The screen asks after that one recording. "Writing out your words…" while it is written out. A check that cannot get through says "Couldn’t finish writing out that recording." and **Try again** asks after the same recording ("Nie udało się spisać tego nagrania." and **Spróbuj ponownie** when the app is in Polish). A take the server marks failed says to record it again. **Record it the right way**: the same line said correctly, **Say it again**, **Import audio** or **Keep**, and **This one** again when that recording is cut into moments. The pair shows both kept moments, **Your mistake** and **The right way**, and their VV suites side by side, **Vocal** and **Verbal** (backend N709: pitch, voice quality, loudness, voice colour, fluency; fillers, hedges, repairs, tag questions, intensifiers, politeness, sentence length). **Continue** starts the next. An error with no right way yet opens first next time. Acted recordings are never in a coach's queue or the Corpus list. No fix picking and no AI voice in Act it.

5. **Corpus clips are not labelled here** (N722). The Corpus switch, the batch of clips, and the count of corpus labels are gone. The import rows stay stored. App Takes still ask **What should it get?**.

6. **The right way of a labelled corpus clip** (N712, N713). **Generate the right way** shows the new line and plays the guided audio next to the original. **In their voice** is a separate click on that clip: the speaker says the corrected version, the new line or the guided delivery. Nothing clones until that click. If the provider refuses, the screen shows that error and does not play another version in its place. Then **Approve** keeps what he heard, **Reject** keeps a **Reason** when he types one, and **Correct** lets him **Record it the right way** or **Import audio** and **Keep** that version. The kept audio is that clip's intervention.

A switch on top chooses **App Takes** or **Waiting room**. On an app Take, each answer is a label: the chosen clip as needing feedback, with its tool. "None needs it" marks each of the three as needing nothing. Under the questions: how often each picker agreed with these labels on app Takes (N702), and **Your past answers** with **Undo**. Labels are founder-only and are erased with their source. Nothing here changes what a speaker is served.

Gone (N704): Experiments, the AI tile's chat, the calibration chat and retry, the cue numbers, the span and pitch fields, the pattern names, the clip table and the coach's queues on this screen. "Moments to answer" stays in the coach's queue; "Do you hear it?" stays for other coaches in the coach panel.

### 7. Order of work

Build end to end, test with the founder's own voice, then counsel (L12,
L13, the data processing agreement with ElevenLabs, the AI Act Article 50
assessment), then launch.

Counsel approved L12 and L13 (founder, 2026-10-20, on the flow page's
first review).


## 2. In flight

One line per piece of work: `item · what it is · the rules it touches · where it stands · PR`. The session
doing it fills its line in its PR and deletes the line when the work is merged (the change goes to §6).

Nothing in flight.

## 3. Still open

- **§1 in the present tense.** §1 is the lock as written, with its amendments after it. The next change to
  this screen rewrites the part it touches in the present tense, the way the walk's page did (backend N107).

## 4. Where it lives

Frontend, guarded by `scripts/flow-pages.txt` (a change must change this page):

- `src/components/willab/LoungeAiVoiceBubble.tsx`
- `src/services/api/aiVoice.ts`
- `src/app/api/v2/user/ai-voice/route.ts`
- `src/app/api/v2/user/confidence-practice/[practiceId]/ai-voice/`

Frontend, shared (guarded by another page):

- `src/components/willab/walk/WalkAiVoice.tsx`: the clip inside the walk, guarded by the walk's page (C6)
- `src/components/account/AiVoiceCard.tsx`: the card on Data & consent, guarded by the consent page

Backend (`wilplus/backend-cursor`): the lock file this page replaces, [`docs/FOUNDER-LOCK-ai-voice-practice-2026-10-12.md`](https://github.com/wilplus/backend-cursor/blob/main/docs/FOUNDER-LOCK-ai-voice-practice-2026-10-12.md) (history).

## 5. Prototypes

Every prototype link in §1, in the order it first appears:

- <https://claude.ai/artifact/G8Am3fR3f3SzAdTkwyUGKZ>
- <https://claude.ai/artifact/1AUfoqBtZThxVbQKz1BTih>
- <https://claude.ai/artifact/RYMPxAqSyHinRStymsGwFr>
- <https://claude.ai/artifact/Ut2SqvHCoJ1hvH8dp17yQe>

## 6. Changes

- 2026-12-11 · N792 · The BFF routes of the AI voice (`/api/v2/user/ai-voice`, the confidence-practice AI voice and the Lounge moment's Voxtral routes) are deleted. Their backend went in the first pass, so they already answered 404.
One line each, newest first: `date · N · what changed · PR`.

- 2026-12-01 · N733 · Training guidance separates audible activation from the speaker's threat or challenge appraisal. Valence is outside Picker matching, coaching decisions and outcome checks · docs only
- 2026-12-03 · N751 · The workbench can hear the exact fragment’s saved Voxtral example after the blind observation and approve a corrected render for that fragment’s chat playback.
- 2026-11-30 · N729 · The founder can open eligible real Takes in the Waiting Room, narrow a nomination or select missed words on the original timeline, and save a blind observation before reading any original suggestion. The Library keeps approved versions for those exact bounds and links an eligible later Take when selected · BE (paired PR), FE (this PR)
- 2026-11-29 · N723 · Training keeps exact accepted After playback and shows the human better take on the same Library moment. The detail view drops its duplicate Measure control · FE (this PR)
- 2026-11-29 · N722 Waiting room · Saved moments return to their own filter and show the VV suite when it is ready. Setup uses Next / Dalej · FE (this PR)
- 2026-11-29 · N722 Training capture · New moments and correction takes use the conversational chat mic. The setup advances with Continue, and capture shows the start, elapsed time and finished draft before Save recording · FE (this PR)
- 2026-11-29 · N722 Training layout · App Takes, Waiting room and Library use one navigation row. New moments and correction takes show the recording bar with elapsed time · FE (this PR)
- 2026-11-28 · N722 · The Corpus tab is gone. Waiting room and Library replace it and Act it. A moment is the clip and the generated after; Accept waits until the after has been played · BE (N722 PR), FE (this PR)
- 2026-11-28 · N719 · Act it asks after the one recording being written out. A check that cannot get through says so, and Try again asks after that same recording. The words are not held for the VV suite · FE (this PR)
- 2026-11-28 · N711 · Act it's recording uses the chat's recording bar, so the time so far shows, and the take stops at three minutes · FE (this PR)
- 2026-11-28 · — · Act it asks after one recording, not the whole acted list, and keeps waiting while transcription runs. The three-minute cutoff was reporting a take that was still being written out · FE #1513
- 2026-11-28 · N713 · After the right way is heard, Approve keeps it, Reject keeps a reason, and Correct keeps his own recording; the moment, the intervention and the matched pair stay on the clip · BE (this PR), FE (this PR)
- 2026-11-28 · N712 · On a labelled corpus clip, Generate the right way shows the new line and plays the guided audio; In their voice, a separate click, has that speaker say the corrected version. A provider refusal is shown as it came back and is never automatic · BE (this PR), FE (this PR)
- 2026-11-28 · N710 · On the corpus, Measure starts the VV picker; a recording already measured shows its line without it · FE (this PR)
- 2026-11-28 · N711 · Act it records a longer take, or imports an audio file, and the founder keeps one of the moments it is cut into; that moment is the acted example · BE (this PR), FE (this PR)
- 2026-11-28 · — · Act it's wait no longer measures while it asks whether the recording is written out, so the wait finishes or shows the failure it already had · BE #2083, FE #1506
- 2026-11-28 · N710 · On the corpus, a clip shows what the VV picker thinks it looks like; This one asks which mistake and keeps that error name; Your mistakes counts pairs and corpus labels per name · BE #2082, FE #1505
- 2026-11-28 · N709 · Act it is a pair: the error, then the same line said the right way, both written out and measured with the VV suite and shown side by side; picking fixes and the AI voice leave Act it · BE (N709 PR), FE (this PR)

- 2026-11-27 · N708 · Act it: the founder names a mistake in the tense state, records it and labels its fixes (AI Audio, Rephrase, Sniper, Coach video) on the acted clip; the recording goes through the corpus import lane, kept out of coach queues · BE (N708 PR), FE (this PR)

- 2026-11-27 · N706 · AI Audio is shaped by recording the line the right way; ElevenLabs speech-to-speech says it back in the founder's own voice copy; own Takes only · BE (N706 PR), FE (this PR)
- 2026-11-26 · N705 · more than one fix per clip; Sniper keeps a chosen speed and pause places, Rephrase the accepted or edited wording next to the app's; the panel says whether no Takes were found, none had clips, or all are answered · BE (N705 PR), FE (this PR)
- 2026-11-26 · N704 · AI is the Training panel, one question per screen: which clip needs feedback, then what it should get; Experiments, the chat, the calibration chat, the clip table and the queue rows leave it · FE (this PR)
- 2026-11-26 · N702 · Training's clips are one table per source (Your Takes, Training Corpus), a row per clip with its label and **Label** to open it, instead of choosing a recording and then a clip; the coach's three queues fold into one "Waiting for you · N" line · FE (this PR)
- 2026-11-25 · N702 · AI → Training is one page: for the founder, the labeling page with the coach's queues on top; the kept-replies count (20, 200), the dead "Standard / Your own" switch and "Images, coming" are gone for everyone; Pattern Library opens with how often each picker agreed with the founder's labels · BE (N702 PR), FE (this PR)
- 2026-11-04 · — · §1 (N120, N123): the rules text brought in line with N379 and N338: no "Your turn." in the One thing walk's fix; N123's said fresh marked as replaced by the signed lines, rotating; no rule changes · docs (this PR)
- 2026-11-04 · N459 · the walk's AI clip on a moment too long for it (17 s at the slow reading) says the part around what it teaches (`fit_to_clip`), whole sentences where they fit; the practice is re-pointed to those words before any try and the answer serves them as `clip.passage`, so the try asks for the same words. Was: the clip failed and only the tip in words showed · BE N459 log (#1689), BE (next PR), FE (this PR)
- 2026-11-03 · N425 · the One thing walk's AI clip only on a moment whose own clip shows a problem it can teach, the strongest problem, never the runner-up; with none, no clip and no default ("Lean on …") in the walk's fix; the Clearer version's example keeps the default · BE N425 log (#1664), BE #1669, FE (this PR)
- 2026-11-03 · N379 · in the One thing walk's fix: no "Your turn." under the clip; the dots and the label L1 are not read aloud until the clip is ready · FE (this PR)
- 2026-11-03 · N373 · the One thing walk's fix waits ten seconds on a clip being made, then the words; a late clip joins as its player alone, never above a try · FE (this PR)
- 2026-11-03 · N370 · with no clip, the One thing walk's fix keeps its tip in words and the exercise's video; an unavailable clip carries what it would have fixed once chosen · BE #1621, FE (this PR)
- 2026-10-30 · N289 · the clip is for the weakest moment only; a praise gets none. Was: every praise practised with a clip (N122) · BE #1528, BE #1529, FE (this PR)
- 2026-10-28 · — · wording: the try is checked on its voice score (Δ ≥ +0.05, N84), not willfidence, as built and as the walk's page H1 says; no rule changes · FE (this PR)
- 2026-10-26 · N188 · the limits: 3 clips a day and 20 a month for each speaker, and no new voice while the plan's voice slots are full; was 10 a day with no monthly limit · BE #1363
- 2026-10-23 · N120, N122 · built: the clip in one short bubble (opener, tip by problem with the speaker's phrase, the clip, "Your turn." / "Try again."), the server naming the clip's `problem` and `phrase` as soon as it chooses them; a praised moment's practise gets its clip, started early by the bake like a corrected moment's · BE #1279
- 2026-10-23 · N122 · a praised moment is practised with a clip too; was "Never with praise" and "Praise still never gets a clip" · decided, build in §2
- 2026-10-23 · N120 · the AI clip comes in one short bubble, an opener, one tip ", like this:", the clip and "Your turn." or "Try again."; was L4, the clip, L3 and L14–L18 under the player, and L5 after a try · decided, build in §2
- 2026-10-21 · N107 · this page replaces backend `FOUNDER-LOCK-ai-voice-practice-2026-10-12.md` as the place the rules live; the lock stays as history · BE #1241, FE #928
