# The Ideal Text page and its helper words

> **Label: In force** · one of the rules, read in N95's order. Every doc and its label: [the master doc](https://github.com/wilplus/backend-cursor/blob/main/README.md) (N106).

One page for the Ideal Text page outside the walk: the page, the Feedback sheet, the paragraph sheet, the helper words, Presentation Mode and the export. Started 2026-10-21 (backend N107) from the founder lock it replaces, backend
[`FOUNDER-LOCK-helper-words-2026-09-30.md`](https://github.com/wilplus/backend-cursor/blob/main/docs/FOUNDER-LOCK-helper-words-2026-09-30.md), which stays as history and is no
longer edited. It works like [`feedback-walk-and-chat.md`](feedback-walk-and-chat.md): §1 is the present, a
change is a line, and the design-lock check refuses a change to a file in `scripts/flow-pages.txt` without
this page.

§1 holds the lock as it stood on 2026-10-21, word for word, so every signed word stays as it was signed. Its
amendments follow its first text, and a later amendment wins over an earlier part. Paths in §1 are in the
backend repo unless they start with `src/`. Rewriting §1 in the present tense is open (§3).

Much of this lock was superseded for the walk on 2026-10-06: the walk through the text, praise, practise and the helper words inside the walk are on the walk's page ([`feedback-walk-and-chat.md`](feedback-walk-and-chat.md), C and F), and **where the walk's page covers the same thing, the walk's page wins**. What stays here is the Ideal Text page's own lock.

Ideal Text uses the same full-width document layout in a Take exchange, from an older Take card, and from a direct open. Each recorded slide sits immediately above the paragraphs attached to it. Historical text uses its own Take's deck and the slide titles recorded with it. If the recorded slide map is missing, the words still appear. The menu holds the existing document tools. Other chat bubbles resume below the document. (Founder, 23 November 2026, N682.)

### The loading frame

When a Take's document is still assembling, the Ideal Text page uses the same
full-surface frame as the recording screen: one centered circular three-dot
loading bubble, one stable content footprint, and no second loader introduced
while the phase changes. Ordinary page reads, route openings and overlays use
the same frame. Typing bubbles remain only as inline feedback for an actual
in-chat response and are not page loaders.

### The document header

The document title and its menu sit at the top of the document. A standalone
open adds the app's close control. The document uses the same reading width
and slide layout inside the Take exchange and from a direct open.

---

## 1. The rules

On iPhone, the document menu and editor actions can draw their buttons with UIKit. Explicit Cancel discards the edit, including a blank draft. Save still waits for confirmation, and Copy retains the existing clipboard formats (N762, N772).

Ask coach from a Take review returns to the scoped project and uses the [shared composer](feedback-walk-and-chat.md#shared-composer-n667). The Ideal Text menu keeps its document actions. An offer to record a new Take appears in the chat.

### One place for the Ideal Text (N691 item 2)

The Ideal Text is read only in the project chat, in its Take's review. Every way into it from the main chat (the Ideal Text card, an older version's card, the recording bubble, "edit the current slide", the first Take's feedback, a Take finished in the chat) opens the project chat on that Take: the Take named, else the Take at the version's index, else the newest. An older version opens as the Take it was made from. There is no full-screen view from the main chat. `src/lib/willab/takeInProject.ts`, `WillabSurface.tsx` (`openTakeInProject`), `Lounge.tsx` (`openIdealText`).

### Ideal text in Take review (N666, N670)

Ideal text appears below the feedback and optional practice in the project's open Take review. The Ideal text button goes directly to it. It has the slide images, readable text, and orange helper words. Each slide can send a question to the same Take's project conversation. The conversation keeps a link back to the slide. Open Ideal text reaches the full document and its existing actions from the review.

Current text uses the existing versioned edit flow. A historical Take's annotations and text edits are saved on that Take. Closing and reopening the review brings back saved edits.

The whole-document editor mounts in RootLayout's content slot above the
global footer, outside the project canvas. Its shared header lays out Back,
the complete title/subtitle and the canonical X in one row. Save, Back, X and browser Back share one in-flight guard. A dirty exit saves first,
and a failed save leaves the draft open. Explicit Cancel discards the editing session
and returns to the last saved revision, including after clearing the field (N762). The delivered document and parts
change only after the versioned CAS confirms persistence. The editor's
original draft stays fixed even if a newer Take refreshes the parent.

`LOCKED 2026-09-30 · B1 yes · B2 yes · B3 yes · B4 yes · B5 yes · B6 yes · B7 yes · B8 yes · B9 yes · B10 yes · D1 yes · D2 yes · D3 yes · D4 yes · D5 yes · D6 yes · D7 yes · D8 yes · D9 yes · D10 yes · Q1 yes · Q2 yes · Q3 no · Q4 no · Q5 no · closed 2026-09-30: Q1 B · Q2 A · Q3 A · Q4 A · Q5 A`

Locked by the founder on 2026-09-30 from the decisions page, with four overrides. Each item below is the locked outcome and the acceptance criteria to check when it is built. The build list and the mocks: <https://claude.ai/artifact/DQ41tdJqgC21SZGnqn9UYR>. The decisions page: <https://claude.ai/artifact/2Vz1UZVEA997UZpwivWWYh>.

### Signed

The founder signed the lock page as a PDF on 2026-10-01 08:38 UTC with a
qualified seal (PAdES, `ETSI.CAdES.detached`, "ARTUR WILLOŃSKI"), eight
pages, title "Helper Words Lock", rendered from the decisions page on
2026-09-30. sha256 of the signed file as received:
`2024740823dbb58284867ae7d88fc0e93250fc0d42bea5d54bb2a8c5a29e3369`. The
file itself stays with the founder (and in the legal bucket if uploaded,
under `phase1-2026.1/founder/helper-words-lock-2026-09-30.pdf`); this
hash is the record. It is a product lock, not a legal-pack artifact: it
registers nothing in the database.

### Overrides

- **B5** — Next on a Yes or In-between. Practise with Skip on No and Not sure only.
  *Amended 2026-10-05 (founder, decisions log N48.3 Q7 A): on a rewrite card the buttons are contract 29b's, not this rule: "Accept and practise" is the one main action and "Keep my words" is the plain-text way out, which changes nothing.*
- **B7** — Two bar colours only, orange and green. Everything else is plain text with no bar.
- **D6** — The paragraph overlay has exactly two states: the practise state and the helper-words-saved state. Playback in both, never the paragraph text.
  *Amended 2026-10-05 (founder, "keep it as it is today"; decisions log N48.1): on a later Take the helper-words-saved state shows no player. The paragraph text is still never shown.*
- **D8** — Only the most above the threshold is displayed. At any moment the Ideal Text holds at most three open feedbacks, up to two of one colour and up to one of the other. A paragraph saved with helper words is done, frees its slot, and does not count; those are unlimited.

### Interpretations to confirm

The five questions closed on 2026-09-30 (Q1 B · Q2 A · Q3 A · Q4 A · Q5 A).

- **Q2 · D8, the third slot (confirmed A)** — Slots fill from the two ends: the highest read above the threshold takes green, the lowest read below it with a practise takes orange, and the third slot goes to the next candidate farthest from the threshold on either side, never a third of the same colour. When only one side has candidates, at most two show.
- **Q3 · B7, locked paragraphs (confirmed A)** — A paragraph saved with helper words carries no bar. Its orange headline is its mark. This keeps 'at most three bars' true.
- **Q1 · B5 and B6, where Practise stops (confirmed B)** — In-between counts as good enough to lock. On In-between the button reads Next and "Practise" is the plain-text link under it; the practise loop is required only for No and Not sure, and ends on the first In-between or Yes.
  *Amended 2026-10-05 (founder, decisions log N48.3 Q7 A): on a rewrite card the buttons are contract 29b's, not this rule: "Accept and practise" is the one main action and "Keep my words" is the plain-text way out, which changes nothing.*
- **Q4 · the mocks (confirmed A)** — Tasks 4, 5 and 6 are built from the three mocks as they stand; later polish rides the same PRs.
- **Q5 · nothing matched (confirmed A)** — Under "Say it again" the signed sentence "Your coach is working on your exercise." stays; the coach request is still raised.
  *Amended 2026-10-05 (founder, decisions log N48.3 Q10 A): "Your coach is working on your exercise." shows only while a coach is active.*

### The build list

#### B1 — The helper words she picked are on the page after every Take, edit or no edit.

Done when:

- [ ] Pick words on Take 1, edit any other paragraph with the pencil, record Take 2: the same words are the headline above the same paragraph on the page.
- [ ] Same result when the edited paragraph is the one that carries the words.
- [ ] The lock survives: the walk shows that paragraph as "Helper words saved".
- [ ] The page, Recording Mode and History show the same words.
- [ ] An end-to-end test for edit-then-Take-2 exists and runs in the gate.

#### B2 — The helper words step opens on Yes and In-between only.

> **Amended 2026-10-07 (decisions log N52.2; contract 24e).** Inside the
> Feedback walk the helper-words step follows a praise, or a practise whose
> try the machine reads as praise; the judgements come after the
> practising, under "Judgement time!". B2 stands as written outside the
> walk and until the walk's switch.

Done when:

- [ ] Judging Not sure in the walk: no "Choose your helper words" step; the sheet moves on.
- [ ] Judging Not sure on a practice attempt: same, back to record.
- [ ] The picker is reachable only after a Yes or In-between, or through Edit on saved words.
- [ ] Contract 24e and 29a say Yes and In-between.

#### B3 — A helper-word pick stops at four words.

Done when:

- [ ] The fifth tap does nothing and the untapped words grey out; the counter reads "N of 4 words".
- [ ] A phrase saved before this change with more than four words is displayed unchanged.
- [ ] Recording Mode shows the cue on one or two lines at the large size, never as a paragraph.
- [ ] Contract 13 states the limit of four.

*Amended 2026-10-06 (founder, Navigation Panel QA8 B; ledger A005; decisions log N51): exception to the third line — a phrase saved before the four-word limit is shown whole in Recording Mode, even where that takes more than two lines. The limit of four and the other lines stand.*

*Amended 2026-10-12 (founder, Claude Code session 2026-10-12, "Increase helper-words limit from 4 to 6"; approved): the limit is six words. Read "four" in B3 as "six" and "the fifth tap" as "the seventh tap"; the counter reads "N of 6 words". Phrases saved under the old limit are unchanged.*

*Amended 2026-10-26 (founder, the docs audit, backend N178): the limit is eight words, as the app has done since 2026-10-15 ("N of 8 words", `HELPER_WORDS_MAX = 8`). Read "four" in B3 as "eight", "the fifth tap" as "the ninth tap", and contract 13's limit as eight.*

*Amended 2026-11-02 (founder, backend N323 item 2): the walk's own helper words, saved whole past eight words (the Clearer version's sentence, their own sentence after "Keep mine"), are shown whole in Recording Mode, as a phrase saved before the limit is (N51), scrolling inside their own space when longer than it (the recording screens' page). The limit of eight stands for a pick by hand.*

*Amended 2026-10-06 (founder, Navigation Panel QA4 A; ledger A004a, A004b; decisions log N51): B3's tap-by-tap model stands — each tap adds one word, the fifth tap does nothing and the untapped words grey out. The 26 September two-tap rule (the run-based picking A004a and A004b describe) is retired; the designer rebuilds the picker to this lock.*

#### B4 — Helper words have their own overlay.

Done when:

- [ ] Tapping the orange headline on the page opens it; tapping Edit on the "Helper words saved" screen opens the same overlay.
- [ ] Top: the current words with Delete. Under it one chip per Take that has a version of this paragraph, newest first, the current one marked "now". Delete, like the helper-words card's Edit chip on the paragraph sheet, answers a tap 44 px tall; both look the same (N440).
- [ ] Choosing a chip shows that Take's text as tappable words. There is no playback on this overlay.
- [ ] Tapping updates the top card live and marks it "new"; the button lights only when the selection differs from the saved words.
- [ ] After Delete (confirmed once): no headline on the page, the paragraph is back in the walk, the deleted set is listed in History.

#### B5 — The paragraph overlay: playback, a small judgement label, one main practise card, one History row, and the button.

*Override:* Next on a Yes or In-between. Practise with Skip on No and Not sure only.

Done when:

- [ ] Opens from the paragraph. Shows no paragraph text.
- [ ] Order top to bottom: player, judgement label, practise card, History row, button.
- [ ] The judgement label is one line and visibly smaller than the player.
- [ ] The practise card is a rewrite ("Clearer version"), a praise, or an exercise; an exercise with a video shows the video inside the card above its instruction.
- [ ] Judgement Yes: the button reads "Next" and nothing under it.
- [ ] Judgement In-between: the button reads "Next" with "Practise" as plain text under it; tapping it opens the practise screen for the card shown.
- [ ] Judgement No or Not sure: the button reads "Practise" with "Skip" as plain text under it.
- [ ] Audio unclear: grey label, no practise card, "Next".

*Amended 2026-10-05 (founder, decisions log N48.3 Q7 A): on a rewrite card the buttons are contract 29b's, not this rule: "Accept and practise" is the one main action and "Keep my words" is the plain-text way out, which changes nothing.*

#### B6 — Practise for every moment judged below In-between, as long as she wants, until In-between or Yes, then helper words and the lock.

Done when:

- [ ] Tapping Practise opens the words to say as the main text of the screen; an exercise shows its video above; one record button; Skip in plain text.
- [ ] The words stay on screen while recording; Stop ends the attempt.
- [ ] After Stop: the five answers with the passage in small print above them.
- [ ] No, Not sure or Audio unclear on an attempt: back to record the next attempt. Attempt 10 works like attempt 1.
- [ ] Yes or In-between on an attempt: the picker over the attempt's own words, four at most; save shows "Helper words saved" and the walk continues.
- [ ] The paragraph text on the page is unchanged by any attempt; only a Take rewrites it.
- [ ] Rewrite, exercise and plain moment all reach these same screens.

#### B7 — Two bar colours: green above the confident threshold, orange below and matched to practise. Everything else plain, full width.

*Override:* Two bar colours only, orange and green. Everything else is plain text with no bar.

Done when:

- [ ] Only green and orange bars exist on the page; no grey or black bar anywhere.
- [ ] A paragraph without an open feedback is plain text, flush left, the same width as a barred paragraph. No indent, no empty margin.
- [ ] Green marks an open feedback read above the threshold; orange marks one read below it with a practise attached.
- [ ] A paragraph saved with helper words has no bar; its headline is its mark.
- [ ] Never more than three bars at once.

#### B8 — The walk goes top to bottom through the text; a locked paragraph is a Next screen.

Done when:

- [ ] "Review feedback" visits the open feedbacks and the locked paragraphs in text order, across slides.
- [ ] A locked paragraph shows "Helper words saved", the player, the words, History, and Next only. No judgement question, no practise card.
- [ ] A paragraph with neither an open feedback nor saved words is not a screen in the walk; it still opens from the page.
- [ ] The end card follows the last screen.

#### B9 — The new words are signed as listed.

Done when:

- [ ] These strings appear exactly: "Your judgement:", "Skip", "Next", "N of 4 words", "Helper words" (eyebrow above the headline), "These replace your Take 1 words. Those stay in Earlier Takes.", "Say it this way", "From your attempt", "History", "This paragraph".
- [ ] No other new user-facing string lands on these screens; the copy file diff shows only these.

*Amended 2026-10-05 (founder, decisions log N48.3 Q9 A): the signed strings also include "Delete helper words", "Tap words from any Take", "Confident" / "Not confident", "Accept and practise", "Keep my words" and "Say it this way · accepted".*

*Amended 2026-10-05 (founder, decisions log N48.3 Q8 A): the words on these screens are: "Next" wherever this lock says Next (the screens' "Done" becomes "Next"); "Record Take N" (not "Record again"); the judgement answers read "Yes" and "No" (not "Yes — Confident" and "No — Not confident"); the header caption reads "AI-generated text · Take N"; the rewrite card is "Clearer version" (not "Small rewrite"); "Edit" (not "Choose different words"); the Take 1 note ("These replace your Take 1 words. Those stay in Earlier Takes.") shows in the paragraph sheet's picker; and the Lounge's door back reads "Practise again" (not "Keep practising").*

#### B10 — The page note after a new Take and the automatic pre-selection stay parked.

Done when:

- [ ] No note appears on the page after a Take.
- [ ] The picker opens with the saved words pre-selected and nothing else.

#### T11 — The window of three: the backend chooses on every read which open feedbacks are surfaced.

*Override:* Added after the lock, 2026-09-30: the task D8 needs and the list lacked.

Done when:

- [ ] The served Ideal Text carries at most three open feedbacks at any time, chosen by the rule in Q2.
- [ ] Saving helper words on one frees its slot on the next read, without a new Take.
- [ ] Deleting helper words returns that paragraph to the candidate pool.
- [ ] The Manager still evaluates every block; only the surfacing is windowed. Contract 24b and 24c amended.
- [ ] No count, rank or score reaches the client; it receives the open items and the tier colour.


### The divergences

#### D1 — Practise is the default follow-up for every judgement below In-between.

Done when:

- [ ] Every No or Not sure shows a practise card; when nothing matched, the card is "Say it again" on the plain moment with "Your coach is working on your exercise." under it.
- [ ] No judgement ends on an overlay with nothing to do.

*Amended 2026-10-05 (founder, decisions log N48.3 Q10 A): "Your coach is working on your exercise." shows only while a coach is active.*

#### D2 — No attempt cap.

> **Amended 2026-10-07 (decisions log N54.2, N55 CM3b A; contract 29a).**
> Inside the Feedback walk the practise loop stops after the third try that
> is not praise, with a signed thank-you line, and moves on to "Judgement
> time!". D2 stands as written outside the walk and until the walk's switch.

Done when:

- [ ] No counter of attempts remaining is shown or enforced.
- [ ] Contract 29a says as long as she wants, or until In-between or Yes.

#### D3 — Praise follows the same button rule as every card.

Done when:

- [ ] Praise with Yes or In-between: Next.
- [ ] Praise with No or Not sure (the matrix's better-than-expected cells): Practise with Skip, the praise still shown.

#### D4 — Helper words can be deleted.

Done when:

- [ ] Delete on the overlay, confirmed once, clears the words and the lock.
- [ ] The deleted set is listed in History with its Take.
- [ ] Contract 13 no longer says there is no way back.

#### D5 — Helper words can be taken from any earlier Take.

Done when:

- [ ] Every Take with a version of the paragraph is a chip; its text is tappable.
- [ ] Words taken from Take 1 that Take 2 did not say show as the headline with nothing italic; once said again in a later Take they turn italic.

#### D6 — The paragraph overlay has two states and never shows the paragraph text.

*Override:* The paragraph overlay has exactly two states: the practise state and the helper-words-saved state. Playback in both, never the paragraph text.

Done when:

- [ ] State one, practise: player, judgement label, practise card, History, Practise or Next.
- [ ] State two, saved: player, the helper words, History, Next.
- [ ] No third layout exists; no paragraph text in either.

#### D7 — The judgement is a small coloured label.

Done when:

- [ ] Green for Yes, blue for In-between, red for No, yellow for Not sure, grey for Audio unclear.
- [ ] Tint behind, full colour on the text, one line, smaller than the player.
- [ ] The machine's read has no colour anywhere on the overlay.

#### D8 — At any moment the Ideal Text holds at most three open feedbacks; saved paragraphs are unlimited and free their slot.

*Override:* Only the most above the threshold is displayed. At any moment the Ideal Text holds at most three open feedbacks, up to two of one colour and up to one of the other. A paragraph saved with helper words is done, frees its slot, and does not count; those are unlimited.

Done when:

- [ ] Count the bars on the page: never more than three.
- [ ] Never more than two of one colour.
- [ ] The green ones are the highest reads above the threshold; the orange ones are the lowest reads below it with a practise.
- [ ] Saving helper words on one frees its slot: the next candidate appears on the next page read, without a new Take.
- [ ] When no candidate remains, no bars; "Record Take N" is the main button.
- [ ] Contract 24b and 24c amended: selection stays per block; surfacing is windowed to three.

#### D9 — Locked paragraphs send no judgement.

Done when:

- [ ] No answer is stored for a locked paragraph on later Takes.
- [ ] The coach queue receives nothing for it.
- [ ] After Delete, the next Take judges it again.

#### D10 — "Skip" and "Next".

Done when:

- [ ] "Skip" is the plain-text link under Practise; "Not now" no longer appears on these screens.
- [ ] "Next" is the button on Yes, In-between, Audio unclear and the saved screen; "Continue" no longer appears on these screens.

*Amended 2026-10-05 (founder, decisions log N48.3 Q7 A): on a rewrite card the buttons are contract 29b's, not this rule: "Accept and practise" is the one main action and "Keep my words" is the plain-text way out, which changes nothing.*


### The open design questions

#### Q1 — The paragraph overlay keeps one collapsed History row.

Done when:

- [ ] One full-width row "History ›" at the bottom, the same size as the judgement label.
- [ ] Opening it lists earlier Takes as single rows: Take number, answer, helper words. Nothing else.

#### Q2 — Delete asks once.

Done when:

- [ ] One confirmation step; cancel keeps the words.

#### Q3 — One Take, one phrase.

Done when:

- [ ] A saved phrase always comes from a single Take's text; switching chips starts a fresh selection.

#### Q4 — No judgement label on the practise screen.

Done when:

- [ ] The practise screen shows only the words to say, the video if any, the record button and Skip.

#### Q5 — Each attempt starts clean.

Done when:

- [ ] The screen for attempt N shows no earlier attempt's clip.


### Contract clauses this lock amends

13 (four words; delete exists), 24b/24c (surfacing windowed to three), 24e (Yes and In-between open the helper words), 24f (Practise as the default follow-up below In-between; Next on Yes and In-between), 24g (two bar colours; no bar otherwise; locked paragraphs carry no bar), 29a (no attempt cap; the loop ends on In-between or Yes), and the design lock L3 (the two overlay states). The amendments land with the PRs that build them, never before.

*Amended 2026-10-05 (founder, decisions log N48.3 Q12 A): the contract texts are brought in line with this lock and its later amendments: 24f (the stale two-greens and weakest-item text replaced by 24g's two bar colours; Practise below In-between, Next on Yes and In-between, 29b on rewrite cards) and 47 (V3 serves every Take). The design lock's L3 still says "the Take stack"; this lock wins.*

### The words (the smoothing fence)

The Ideal Text is the speaker's latest Take, word for word (Never 5). Only
these change silently (the fence of 2026-07-20, backend
`services/transcript_smoothing.py`); every other change is visible and
approvable:

- hesitations, from a closed list per language;
- the same word twice in a row with nothing between ("the the");
- capitals at the start of a sentence;
- the closing marks: one at the end of each paragraph, and a full stop
  between two pieces where the first ends with no closing mark, the next
  begins with a capital, and the speaker paused at least 0.6 seconds there.
  Never before "I", and never in German, where every noun has a capital
  (N126).


### The project's slides, and an archived project's next Take (2026-10-29, N254, N257)

Signed by the founder in the Claude Code chat on 29 October 2026 ("you have
my go"), on the prototype <https://claude.ai/artifact/8heRv4BC6fGg7EzuzuTo4A>.

- **Add slides / Update slides (N257).** The ⋯ menu has one row under
  History: **Add slides** when the project has no deck, **Update slides**
  when it has one (the read's `has_deck`, else whether a deck PDF is
  served). It opens a bottom sheet with the same title, **Upload the new
  PDF. Your next Take uses it.**, a black **Upload PDF** and **Cancel**.
  Upload PDF opens the file picker, PDF only, read by the same deck
  parsing a new project uses; while it goes up the button keeps its label
  and is held, with the voice mark (no signed busy word). Saved
  (`PUT /v2/projects/<id>/deck`), the sheet closes and the toast says
  **New slides ready for Take {n}.** The text does not change: the next
  Take writes it fresh on the new slides, and every old version stays in
  the history (Never 5). A failed upload says the menu's own line,
  "Couldn't save that just now. Give it another go."
- **The same in the chat (N257).** When Will answers a new deck with "You
  can update the slides in this project. Your next Take uses them." and
  the `update_slides` action, no chip shows: a grey card with **Update
  slides** and the same sentence takes the message box's place, as the
  WhatsApp ask does, with **Cancel** | **Upload PDF** under it; the chosen
  PDF shows in the card while it goes up. Saved, Will says **New slides
  ready for Take {n}.** in the thread and the message box comes back;
  Cancel brings it back with nothing sent. "Create project from updated
  deck" and "Keep current project" are gone.
- **Record Take N on an archived project (N254).** When the project is
  archived (the read's `project_archived`), **Record Take N** first asks
  **One project at a time** · **"{current}" will be archived. Its Takes and
  Ideal Text stay safe, and you can bring it back from Settings.** (N260) ·
  **Cancel** | **Continue**, where {current} is the project with the newest
  Take. Continue brings this project back, archives the current one, then
  records as before; Cancel stays on the page. With no other project
  current it brings this one back and records without asking. On a project
  that is not archived nothing is asked (Never 3).

### Record Take N and sharing (2026-11-02, N309 item 5; 2026-11-10, N626)

- **Nothing is sent unless the speaker sends it** (N626). **Record Take
  N** records at once, with nothing asked first and nothing sent or
  shared; the new Take's line reads "Only me" and opens "Who hears this
  Take" for that Take afterwards. Opened from the chat's "Record Take N"
  (share mode), the page does the same. The rules: the walk's page, G0.
- Was (N309 item 5, N470, N479): **Sharing is asked once.** From Take 2, **Record Take N** asks the
  sharing screen only the first time ("Record Take 2"), and again only when
  its words change or a community is added; otherwise it records at once
  with the remembered choice, which goes with the new Take and is the line
  under its recording. Opened from the chat's "Record Take N" (share mode),
  the page does the same: the screen when it asks, else straight to the
  recording; the screen's ✕ goes back to the chat. The rules: the walk's
  page, G1 to G3. Was: the screen before every Take from Take 2.

### An older Take's Ideal Text (2026-11-03, N375, N376, N380)

- **The newest card opens this page; an older one opens its own Take.** An
  Ideal Text card older than the project's newest (1.0 when the project is
  at 3.0, or the card at the end of an older Take's walk) opens the words
  that Take made, as they were, read only. Rule 5 stands: an old version is
  shown, never brought back.
- **What it shows:** the project's name and "AI-generated text · Take N";
  "This is what you said in Take N." with an outlined "Go to Take M" (this
  page); the paragraphs slide by slide, each slide's tile and kicker on the
  deck that Take was said on; the helper words each slide had while that
  version was the latest, orange in the words or under the HELPERS label;
  ✕ and "Close". No marks, edits, ⋯ or "Record Take N".
- **One screen per tap:** which page opens is decided before either is
  drawn; a press on an older card starts its read.
- **Not kept:** a card whose version was saved before the history existed
  opens this page with "Take N's words weren't saved. This is Take M." at
  its top. A slide map that cannot be proved shows the words alone.
- The words are signed (N380). The rules for the cards: the walk's page,
  F1.

### When the page can't load (2026-11-09, N552)

Signed by the founder in the Claude Code chat on 9 November 2026 ("Both").

- **It tries again by itself.** When the page can't load it says
  "Couldn't load your ideal text. Try again in a moment." and reads again,
  quietly, 3 seconds and then 10 seconds after the failed load, then stops
  trying on its own. The line stays on screen while it reads, with no
  loader in its place; a read that answers shows the page as usual.
- **"Try again" under the line** (the signed "Try again", outlined and
  round like the app's other failed reads) reads the page again at once,
  whenever tapped; when that read fails too, the two tries start again from
  it. No new words. Was: the line alone, with no second read until the
  page was closed and opened again.

### The shared app rail (2026-11-16, founder-approved)

On a computer, the Ideal Text page, its history, presentation/export view,
editors, loading and error states, and bottom actions use the locked 1080px
app canvas shared by the global logo and hamburger. The full-page layer and
every thin separator still span the viewport. Scrollable document bodies hide
the native scrollbar without disabling wheel, trackpad, touch, keyboard or
programmatic scrolling; the page owns one scroll area at a time. Below 1080px,
the rail remains fluid and keeps each screen's existing side padding.

### Project rehearsal choices (2026-11-23)

This section supersedes the older continuation-footer change notes below.
The Ideal Text displays the document with its own slides and menu. Readiness and
rehearsal choices have been removed from the document. A reply that supplies
`record_again` offers **Record the next take** in the chat. It starts the
project's regular recording flow. Guided exercises still use their own capture.
(Founder, 23 November 2026, N682.)

## 2. In flight

One line per piece of work: `item · what it is · the rules it touches · where it stands · PR`. The session
doing it fills its line in its PR and deletes the line when the work is merged (the change goes to §6).

- (nothing in flight)

## 3. Still open

- **§1 in the present tense.** §1 is the lock as written, with its amendments after it. The next change to
  this screen rewrites the part it touches in the present tense, the way the walk's page did (backend N107).

## 4. Where it lives

Frontend, guarded by `scripts/flow-pages.txt` (a change must change this page):

- `src/components/willab/PageHeader.tsx` — the locked cross-app header/divider primitive used by this page and its authenticated overlays.
- `src/components/willab/IdealTextOverlay.tsx`
- `src/components/TopNavbar.tsx` — shared full-bleed separator and safe-width Back control used by the Ideal Text page and its editor.
- `src/components/willab/IdealTextPastVersion.tsx` — an older Take's card: its own words read only, which Take it is, the way to the latest and the helper words of its time (N375, N380).
- `src/lib/willab/pastIdealText.ts` — which version an older card opens, read before the page is drawn, and its slides (N376).
- `src/components/willab/IdealTextHeading.tsx`
- `src/components/willab/IdealTextMenu.tsx`
- `src/components/willab/IdealTextEditor.tsx`
- `src/components/willab/IdealTextDocument.tsx` and `src/components/willab/IdealTextSlide.tsx`
- `src/components/willab/TranscriptReviewDeck.tsx`
- `src/components/willab/DeckSlidePreview.tsx`
- `src/components/willab/DeckChunkModal.tsx`
- `src/components/willab/ParagraphSheet.tsx`
- `src/components/willab/HelperWordsSheet.tsx`
- `src/components/willab/ExportFormatDialog.tsx`
- `src/components/willab/idealEditCopy.ts`
- `src/components/willab/PresentMode.tsx` — Presentation Mode (guarded since N111).
- `src/lib/willab/presentationDocument.ts` — the export's document (guarded since N111).
- `src/lib/willab/presentationDocx.ts` — the export as Word (guarded since N111).
- `src/lib/willab/presentationPdf.ts` — the export as PDF (guarded since N111).
- `src/lib/willab/helperWordsOverlay.ts` — the helper words over the text (guarded since N111).
- `src/lib/willab/paragraphOverlay.ts` — the paragraph sheet over the text (guarded since N111).

Backend (`wilplus/backend-cursor`): the lock file this page replaces, [`docs/FOUNDER-LOCK-helper-words-2026-09-30.md`](https://github.com/wilplus/backend-cursor/blob/main/docs/FOUNDER-LOCK-helper-words-2026-09-30.md) (history).

## 5. Prototypes

Every prototype link in §1, in the order it first appears:

- <https://claude.ai/artifact/DQ41tdJqgC21SZGnqn9UYR>
- <https://claude.ai/artifact/2Vz1UZVEA997UZpwivWWYh>
- <https://claude.ai/artifact/8heRv4BC6fGg7EzuzuTo4A>

## 6. Changes

- 2026-11-25 · N691 item 2 · The recording screens' readout (`IdealTextReadout`, `useReadoutLanding`) and the guest's send gate and ready screen (`SendGate`, `ReadySignUpScreen`, `wallMoment`) are deleted: a finished Take always lands in its project chat, where its Ideal Text is a bubble.
- 2026-11-24 · N691 item 2 · The main chat's full-screen Ideal Text, its older-version screen and the guest's sign-up screen in front of it are gone; every way in opens the Take in its project chat.
- 2026-11-23 · continuation-scope repair · one consumed scope contract replaces redundant start/time fields; fragment bounds reach the real recorder and whole rehearsal can pass five minutes; EN/PL fixed labels use the active UI locale. Tests exercise actual recording navigation and the microphone/upload boundary. Earlier continuation-footer entries are historical; §1's project rehearsal choices describe current behavior. Requested in this chat; no deployment.

- 2026-11-18 · On a paragraph opened for its saved helper words, “Edit the helper words” opens the helper-word editor with the saved cue selected on the Take that contains it. A replacement from an earlier Take is saved with its source Take and handed to the next recording.
- 2026-11-18 · History protection · the retired strengths client stays removed. App Model SET-07's stable `src/services/api/strengths.test.ts` story now exercises the surviving authenticated Take-deletion BFF and proves that its 409 `TAKE_HAS_LINEAGE` explanation reaches the caller unchanged.
- 2026-11-18 · Save recovery · only a confirmed write updates the displayed document. A rejected stale-version/CAS write refreshes the server head and leaves the editor open with its draft; the speaker explicitly retries. Save, Back, X, Cancel and browser Back all use the same in-flight guard. Success is shown once by the host after the editor closes.

One line each, newest first: `date · N · what changed · PR`.

- 2026-11-18 · N663 · the project-practice footer is one side-by-side choice:
  white **Rehearse this again** with the chunk's red/yellow/green readiness dot,
  and black **Continue practice**. The whole-document editor has a Back control;
  visible Back and device/browser Back save a changed draft through the same
  versioned user-edit contract and stay on the draft when the save fails. The
  delivered document keeps its last server-saved words on every failed save; a
  successful save returns to it with the newly saved words. The duplicate
  project-card slide heading is removed and the card is proportionally
  tightened · BE, FE (this PR)
- 2026-11-16 · N461 · the project-practice Ideal Text footer has only the two
  recording actions: "Continue practice" advances to the next fragment (or
  reopens the final fragment) and "Repeat this fragment" keeps the current
  fragment; both write the scoped recording resume before opening the real
  recorder. The small delivery-status line is not part of this action area.
  The ⋯ menu also opens "Edit ideal text", whose valid whole-document changes
  use the existing versioned `user-edit` contract and remain in the document's
  history · FE (this PR)
- 2026-11-16 · An Ideal Text with no project name uses the coach document's empty name when one is published, and otherwise "Your ideal text". · FE (this PR)
- 2026-11-16 · project fragment-decision repair · every route to a current project's source Ideal Text (the result card, Feedback walk, or Continue recording) keeps the project decision footer: Continue to next fragment / Finish presentation and Repeat this fragment. The generic Record Take N footer remains for non-project Ideal Text entry, never as a fallback that loses a project fragment choice (`ProjectChat.tsx`). Was: only Continue recording carried the decision, while the same text opened from its card or walk fell back to Record Take N · FE (this PR)
- 2026-11-16 · founder-approved shared app rail · Ideal Text, history, presentation/export, editor states and bottom actions align with the locked 1080px app canvas used by the global logo/hamburger shell; full-page layers and thin separators remain viewport-wide; native scrollbars are hidden without disabling scrolling; narrower layouts remain fluid with their existing padding · FE (this PR)
- 2026-11-16 · N461 · a project's Continue recording path uses the source Ideal Text as the fragment decision: Continue to next fragment or Repeat this fragment. The durable Ideal Text result is unchanged · FE (this PR)
- 2026-11-16 · loader contract · the document-assembly wait keeps the canonical centered frame and one indicator while the Ideal Text readout settles; it does not add a page-specific loader during the processing hand-off · FE (this PR)
- 2026-11-17 · founder-approved loader correction · the Ideal Text page and its processing hand-off use one stable full-surface shell with one centered circular three-dot bubble; no progress, ring or bottom-corner variant is introduced, and inline dots remain only for a real in-chat response · FE (this PR)
- 2026-11-18 · Ideal Text editor save hardening · the editor sends the current user-edit CAS v2 state (document revision/hash, part lineage and idempotency key); Save, Back, X, Cancel and browser Back share one save-safe exit path, with failed or authority-refused writes keeping the draft mounted and showing localized status copy; the shared navbar wraps the full title/subtitle instead of clipping them · FE (this task)

- 2026-11-18 · N461 · a project's Continue recording path uses the source Ideal Text as the practice decision: Repeat this fragment or Rehearse whole presentation. The fragment keeps the latest Feedback Walk span; the whole choice starts the complete text. The durable Ideal Text result and Feedback Walk semantics are unchanged · FE (this PR)
- 2026-11-18 · N461 · when a project Feedback Walk is closed, its final handoff reveals the completed Take's Ideal Text in the same overlay; closing that page still returns to the project conversation (`IdealTextOverlay.tsx`, `ProjectChat.tsx`) · FE (source thread 01a1d59c-9be3-7640-b932-b4cbf92ab66e)

- 2026-11-10 · N626 · §1, "Record Take N and sharing": "Record Take N" (`IdealTextActions.tsx`) records at once with nothing sent or shared and no earlier choice reused, and posts the line "Only me" for the new Take; the sharing screen no longer opens from this page. The button and its words are unchanged. The rules: [`feedback-walk-and-chat.md`](feedback-walk-and-chat.md) G0 · BE #1907, FE (this PR)
- 2026-11-09 · N565 · `ONE_THING_COPY` in `idealEditCopy.ts`: their best's line becomes "To our ears, this one sounded really sure." or "To us, this one sounded really sure." (`best`, `bestToUs`); nothing on the Ideal Text page itself changes. The walk's rules: [`feedback-walk-and-chat.md`](feedback-walk-and-chat.md) C2, K · BE N565, FE (this PR)
- 2026-11-09 · N557 · `ONE_THING_COPY` in `idealEditCopy.ts`: "And here's one moment to try another way:" and "The rest of this Take held up just as well." replace the fix's opener and the good Take's line; nothing on the Ideal Text page itself changes. The walk's rules: [`feedback-walk-and-chat.md`](feedback-walk-and-chat.md) C2, K · BE N557, FE (this PR)
- 2026-11-09 · N552 · when the page can't load (`IdealTextOverlay.tsx`), it reads again by itself 3 s and 10 s after the failed load and then stops, "Couldn't load your ideal text. Try again in a moment." staying on screen meanwhile, and an outlined "Try again" under the line (`IDEAL_EDIT_COPY.feedbackRetry`) reads at once, a failed tap starting the two tries afresh; §1 gains "When the page can't load". No new words. What stops: the line alone, with no second read until the page was closed and opened again · BE N552 (#1818), FE (this PR)
- 2026-11-09 · N551 · `ONE_THING_COPY` in `idealEditCopy.ts` gains "Nothing to fix this time." for the walk of a good Take; nothing on the Ideal Text page itself changes. The walk's rules: [`feedback-walk-and-chat.md`](feedback-walk-and-chat.md) C2 · BE N551 (wilplus/backend-cursor#1819), FE (this PR)
- 2026-11-09 · N548 · `ONE_THING_COPY` in `idealEditCopy.ts` loses the closest exercise's two lines ("We don't have an exercise for exactly this yet, so here's the closest one." and "I've asked your speaking coach to make one just for you."); nothing on the Ideal Text page itself changes. The walk's rules: [`feedback-walk-and-chat.md`](feedback-walk-and-chat.md) C2 · BE N548 (wilplus/backend-cursor#1811), FE wilplus/frontend-cursor#1305 and this PR
- 2026-11-06 · N539 · `TranscriptReviewDeck.tsx` tells the walk whether the Take's coach word is still unseen (`coachUnseen`), so a door from the chat after the walk's first opening opens it as a scroll unless that word waits; nothing on the Ideal Text page itself changes, and its own doors (a paragraph, helper words) open as before. The walk's rules: [`feedback-walk-and-chat.md`](feedback-walk-and-chat.md) B10 · BE N539, FE (this PR)
- 2026-11-06 · N536 · Two lines join `ONE_THING_COPY` in `idealEditCopy.ts` for the walk's fix whose Clearer version was lost on the way; nothing on the Ideal Text page itself changes. The walk's rules: [`feedback-walk-and-chat.md`](feedback-walk-and-chat.md) C2 · BE N536, FE (this PR)
- 2026-11-04 · N505 · "Record Take N" and "Close" keep 8px above, on each side and below; the text stops 8px above the button, and "Close" still adds nothing under it (N280). Same for the transcript's Save and Cancel. The rule is the walk page's J9 (`IdealTextOverlay.tsx`, `IdealTextReadout.tsx`, `TranscriptReviewDeck.tsx`). Was: 16px sides, 0px above · BE, FE (this PR)
- 2026-11-04 · N122, N499 · `IdealTextOverlay.tsx` `LensFrame`, the walk's loading screen over this page, draws the typing dots at the bottom, where the walk's first bubble lands, once it is still loading after 0.3 s (was: at the top left, at once); nothing on the Ideal Text page itself changes. The walk's rules: [`feedback-walk-and-chat.md`](feedback-walk-and-chat.md) B5 · BE #1738, FE (this PR)

- 2026-11-04 · N470, N479 · "Record Take N" (`IdealTextActions.tsx`), with the backend's switch for sending on, reads the people in your chats and your last choice, 1.5 s at most, then records at once with it, asks with the new screen, or, with nobody in the list, records with nothing sent; off, or failing, it is today's sharing exactly; `idealEditCopy.ts` gains the screen's signed words (`WALK_COPY.sendBubbles`, `sendSelectAll`, `sendLastSent`, `sendEveryone`); the page itself does not change. The rules: [`feedback-walk-and-chat.md`](feedback-walk-and-chat.md) G and §6 · FE (this PR)
- 2026-11-04 · N459 · `idealEditCopy.ts` gains the slow Sniper's signed tip (`ONE_THING_COPY.slowTip`, "keep “{words}” moving"); nothing on the Ideal Text page changes. The walk's rules: [`feedback-walk-and-chat.md`](feedback-walk-and-chat.md) §6 · FE (this PR)
- 2026-11-04 · N458 · `TranscriptReviewDeck.tsx` opens the Feedback walk once its reads are in (the speaker's name, the last walk's fix, the Sniper's stretch), at most 2.5 s after its moments are there; nothing on the Ideal Text page changes. The walk's rules: [`feedback-walk-and-chat.md`](feedback-walk-and-chat.md) §6 · FE (this PR)
- 2026-11-03 · N452 · `idealEditCopy.ts` gains the slow Sniper's signed line (`ONE_THING_COPY.keepItMoving`, "You slowed down here. Keep it moving."); nothing on the Ideal Text page changes. The walk's rules: [`feedback-walk-and-chat.md`](feedback-walk-and-chat.md) §6 · FE (this PR)
- 2026-11-03 · N435 · `idealEditCopy.ts` gains the One thing walk's two signed lines (`ONE_THING_COPY.keepWords`, "Your words it is."; `letItBreathe`, "You rushed here. Let it breathe."); nothing on the Ideal Text page changes. The walk's rules: [`feedback-walk-and-chat.md`](feedback-walk-and-chat.md) §6 · FE (#1209)
- 2026-11-03 · N440 · the helper-words card's Edit chip (`ParagraphSheet.tsx`) and the overlay's Delete (`HelperWordsSheet.tsx`) answer a tap 44 px tall; was the 26 px chip and the 20 px word. They look the same · FE (this PR)
- 2026-11-03 · N401 · a deckless deck in its own words draws its slide tile from the slide's own title, as the recording screen draws it (`DeckSlidePreview` `slideTitle`, `DeckSlideThumb`, `TranscriptReviewDeck`): the first Take's five questions show as its slides, each with its small title, instead of the stand-in deck's pictures; the stand-in deck's titles still draw its pictures · BE N401, FE (this PR)
- 2026-11-03 · N397 · the page hands the Feedback walk each paragraph's slide title from the deck's `slideTitles` (`TranscriptReviewDeck.tsx`, `partTitle`), so the walk's bar names a slide by its title; the page itself is unchanged · BE N397 log (#1653), FE (this PR; the walk's page B6)
- 2026-11-03 · N405 · —: `idealEditCopy.ts`, the copy this page shares with the walk, gains the One thing walk's signed "Okay, we'll skip this one." (the walk's page C7, K). Nothing on the Ideal Text changes · FE (this PR)
- 2026-11-03 · N375, N376, N380 · §1 gains "An older Take's Ideal Text", the rules of the older version's page as they stand (until then only in the change lines and the walk's page, F1); the code simplified with the same behaviour: the card's version is looked up once (`pastIdealText.ts`), and a slide's paragraphs are handed to the page as they are, not joined and split again · docs, FE (this PR)
- 2026-11-03 · N380 · an older Take's version says "This is what you said in Take N." above its text with "Go to Take M" (an outlined button to this page), and its slides carry the helper words of that time, orange as this page draws them (`HelpersLabel`, now exported from `TranscriptReviewDeck.tsx`, for words the text no longer says); this page takes one line at its top, "Take N's words weren't saved. This is Take M.", when an older card's version was not kept (`IdealTextOverlay.tsx` `notice`). The words are signed (N380) and live in `idealEditCopy.ts` (`PAST_TAKE_COPY`). Was: none of these · BE N380 log, FE (this PR)
- 2026-11-03 · N376 · an older Take's version shows its paragraphs as this page groups them, slide by slide with the slide's tile and kicker ("Slide N", "Your talk") on that Take's own deck, read only with no pencil; a version with no proven slide map shows its words alone; one screen per tap, the choice made before the page is drawn (`pastIdealText.ts`). Was: plain paragraphs, and a loader that could turn into this page · BE N376 log, FE (this PR)
- 2026-11-03 · N375 · an older Take's Ideal Text card opens that Take's words, read only, in this page's frame: the heading, "AI-generated text · Take N", the paragraphs, ✕ and "Close"; no helper words, marks, edits, ⋯ or "Record Take N" (`IdealTextPastVersion.tsx`); the newest card opens this page as before. Rule 5 stands. Was: every card opened this page ([`feedback-walk-and-chat.md`](feedback-walk-and-chat.md) F1) · BE N375 log, FE (this PR)
- 2026-11-02 · N323 item 2 · B3: a line says the walk's own helper words, saved whole past eight words, are shown whole in Recording Mode, as a phrase saved before the limit is; nothing on screen changes · docs (this PR)
- 2026-11-02 · N347 items 3 and 4 · no change to this page's screens: the shared copy file (`idealEditCopy.ts`) gains the pace game's signed tip, "give “{words}” more room", for the walk's "Last time: give “{words}” more room." (`ONE_THING_COPY.paceTip`; the walk's page, C0a and K); one set of helper words per slide, the newest wins, as built: when two moments on one slide both give helper words, the later pick is the one the recording screen shows and this page marks ([`feedback-walk-and-chat.md`](feedback-walk-and-chat.md) C3) · BE n347, FE (this PR)
- 2026-11-02 · N338 · §3: the app's own words ("rewrite", "Take", "Ideal Text") are not added to every Take's word hint; the open item on "route ride" is closed, not built · docs (this PR)
- 2026-11-02 · N309 · no change to this page's screens: the shared copy file (`idealEditCopy.ts`) gains the One thing walk's signed words (`ONE_THING_COPY`; the walk's page, C and K). The walk's helper words, which now come on their own, reach this page through the same save as a pick, so they show orange on their paragraph as before; a Clearer version's sentence goes to the slide's helper words ([`feedback-walk-and-chat.md`](feedback-walk-and-chat.md) C3) · BE slice4-walk, FE (this PR)
- 2026-11-02 · N309 item 5 · built (§1, "Record Take N and sharing"): "Record Take N" asks the sharing screen once, the first time "Record Take 2" is tapped, and again only when its words change or a community is added; otherwise it records at once with the remembered choice (`IdealTextActions.tsx`); the button, its words and the screen are unchanged. Was: the screen before every Take from Take 2 · BE (slice5-share), FE (this PR)
- 2026-10-30 · N289 · no change to this page's screens: the shared copy file (`idealEditCopy.ts`) gains the Feedback walk's two signed lines for the weakest moment, "Here's one with more in it." and "Your confident moment" (the walk's page, C4, K) · BE #1528, FE (this PR)
- 2026-10-30 · N280 · no space under "Close": the bottom bar's own padding under it goes from 16 px to zero; "Record Take N", "Close", their sizes and gap are unchanged (`IdealTextOverlay.tsx`). Was: 16 px · BE #1514, FE (this PR)
- 2026-10-29 · N273 · a guest's "Done" wall, shown in this page's place, carries the clip of the Take's most confident moment and "This was your most confident moment.", read from the rows the page already holds; nothing on the Ideal Text changes ([`feedback-walk-and-chat.md`](feedback-walk-and-chat.md) A4) · FE (this PR), BE (N273 log)
- 2026-10-29 · N268 · the walk's copy (`idealEditCopy.ts`) gains the signed line after "Keep my words" and the walk quote's lines; nothing on the Ideal Text changes ([`feedback-walk-and-chat.md`](feedback-walk-and-chat.md) C5, [`principles.md`](principles.md) §1 R) · FE (this PR)
- 2026-10-29 · N260 · the "One project at a time" sentence ends "you can bring it back from Settings." (the ☰ menu's Settings page, N196). Was: "Data & consent" · FE (this PR), BE (N260 log)
- 2026-10-29 · N254, N257 · built: the ⋯ menu's "Add slides" / "Update slides" and its sheet (the new deck stays in the same project and the next Take uses it, "New slides ready for Take {n}."); the chat's grey card in place of the message box for Will's `update_slides`, replacing the "Create project from updated deck" and "Keep current project" chips; "Record Take N" on an archived project asks "One project at a time" first (§1, "The project's slides…"). Was: a changed deck meant a new project, and an archived project recorded without a word · FE (this PR), BE (with it)
- 2026-10-28 · N126 · built: a full stop goes in silently between two pieces where the first ends with no closing mark, the next begins with a capital, and the speaker paused at least 0.6 seconds (never before "I", never in German); §1 gains "The words (the smoothing fence)". Was: sentences ran together at a seam ("Startup is just a job It's a job…") · BE, FE (this PR)
- 2026-10-28 · — (feedback walk B10, C3) · fixed: the page no longer opens a Feedback walk's helper words by themselves when the deck is up; it asks for the whole walk standing on them, as for any step, so the walk shows around them. The page's own orange helper words open as before. Nothing on the Ideal Text page changes (founder 2026-10-28: "it just opens helper words") · FE (this PR)
- 2026-10-26 · N192 · the shared copy file (`idealEditCopy.ts`) gains the chat's "Feedback walk" and "Edited", and the summary's "Updated with your coach's note · see / hide the earlier version" moves into it from the Lounge; nothing on the Ideal Text page changes · FE (this PR)
- 2026-10-26 · N178 · helper words: up to eight in one pick, as the app does since 2026-10-15. Was: six (2026-10-12) · BE #1339

- 2026-10-23 · N120 · the shared copy file (`idealEditCopy.ts`) gains the walk's hello and the AI clip's short bubble (`AI_CLIP_BANK`) and loses the walk's L2 to L5; nothing on the Ideal Text page changes · BE #1279
- 2026-10-23 · N126 · a full stop may go in silently between two sentences where the speaker paused; was: one closing mark at the end of the document only (the 2026-07-20 fence) · decided, build in §2
- 2026-10-21 · N111 · the page also guards Presentation Mode, the export and the two sheets over the text (§4); no rule changes · BE, FE
- 2026-10-21 · the walk's line over a corrected top moment is one of the confident moment's own lines (`TOP_MOMENT_LINES`) (`idealEditCopy.ts`; the walk's rules are on the Feedback walk page, C2) · FE
- 2026-10-21 · N107 · this page replaces backend `FOUNDER-LOCK-helper-words-2026-09-30.md` as the place the rules live; the lock stays as history · BE #1241, FE #928
- 2026-11-16 · Project practice decision: when Ideal Text is opened as the decision point before the next practice chunk, its footer offers “Continue practice” and “Repeat this fragment”; it does not show a delivery-status line. Both actions open the scoped recorder, including from the final fragment (`IdealTextActions.tsx`, `IdealTextOverlay.tsx`, `ProjectChat.tsx`). Founder-approved Feedback Walk handoff, 2026-11-16.
- 2026-11-18 · N663 · the project-card black Feedback CTA remains in the selected Feedback Walk, including after its moments are complete; the selected Take/range is preserved and this route does not reveal the Ideal Text fallback. The white Ideal text CTA and ordinary Ideal Text review paths are unchanged (`IdealTextOverlay.tsx`, `TranscriptReviewDeck.tsx`, `ProjectChat.tsx`). Founder-Approved: N663, source thread `01a1d59c-9be3-7640-b932-b4cbf92ab66e`, 2026-11-18.
