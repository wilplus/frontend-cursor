# The consent screens and the Data & consent page

**14 December 2026 · N810.** The account name stays visible without a link to the removed profile page. Privacy opens /privacy. Terms keeps its own destination. Settings lists retired default Principles conversations among archived records for deletion and cancellation. A retired section cannot reopen. Consent language and permissions are unchanged.

> **Label: In force** · one of the rules, read in N95's order. Every doc and its label: [the master doc](https://github.com/wilplus/backend-cursor/blob/main/README.md) (N106).

One page for the consent screens (the one acceptance screen, the documents in a window, Nothing was recorded), the policy update prompt and the Data & consent page. Started 2026-10-21 (backend N107) from the founder lock it replaces, backend
[`FOUNDER-LOCK-consent-screens-2026-10-07.md`](https://github.com/wilplus/backend-cursor/blob/main/docs/FOUNDER-LOCK-consent-screens-2026-10-07.md), which stays as history and is no
longer edited. It works like [`feedback-walk-and-chat.md`](feedback-walk-and-chat.md): §1 is the present, a
change is a line, and the design-lock check refuses a change to a file in `scripts/flow-pages.txt` without
this page.

§1 holds the lock as it stood on 2026-10-21, word for word, so every signed word stays as it was signed. Its
amendments follow its first text, and a later amendment wins over an earlier part. Paths in §1 are in the
backend repo unless they start with `src/`. Rewriting §1 in the present tense is open (§3).

---

**5 December 2026 · N762.** The account menu uses the active interface language for its Settings row and account controls. Selecting Language in iPhone search focuses the English and Polish choices.

## 1. The rules

`LOCKED 2026-10-07 · founder in chat: "the consent screens are great; but right now they are not scrollable like that in the real app; so lock it like that" · decisions log N60`

Clickable prototype (the reference for every screen, phone and desktop):
<https://claude.ai/artifact/TuMKSE2BH364ZQ1Eq4UMdd>, version 2. A copy of
the page as locked is kept in `docs/design/consent-screens-2026-10-07.html`.
The frontend's CLAUDE.md carried the rule ("Design lock — the consent
screens") until 2026-10-11; that text is now in
[`docs/history/CLAUDE-2026-10-11.md`](../history/CLAUDE-2026-10-11.md), and today's
CLAUDE.md points here.

### What it covers

1. **First time.** The welcome ("Enter the lab"), the agreement notice with
   the three documents (Terms of Service, Privacy Policy, How AI is used
   here; each "read ✓" once opened), each document's own screen ("Done
   reading" / "Back"), **Where do you live?**, **Three things to confirm**
   (the age tick, the sensitive-information tick, and the Personalised
   practice tick under its own "Optional" label; "Agree and continue" /
   "Do not agree"), and **Nothing was recorded** ("Go back" / "Read the
   documents again").
2. **Data & consent.** Personalised practice, Sensitive information in
   recordings, Help improve WillpowerLab, Archived chats, Email and password
   (amended 2026-10-26, below), Delete my account
   with its confirm and the 7-day cancel, each with its confirm and its
   outcome line.
3. **Before each Take.** **Turn on the learning?** while the training
   switch is off: Skip is not remembered and it asks again before the next
   Take; Yes turns it on and it is never asked again.

### Archived chats

Open **Archived chats** from Settings (N735, N737, N805). The list includes archived personal chats and projects. An archived chat without a project offers **Request deletion**. Confirming sends a request for scoped review. The row stays archived and shows **Deletion requested** after the request is saved. **Cancel deletion** withdraws the pending request. A linked project uses the existing signed confirmation, seven-day cancellation window and deletion process.

### How it scrolls (the reason for the lock)

- Every step scrolls from its true top to its last button on any phone. A
  step taller than the screen starts at its top (the voice mark and the
  heading are never cut off) and its buttons are reached by scrolling.
- A document's screen keeps its title, its version and its buttons still;
  only the document's text scrolls. "Done reading" is always on screen.

### Words

Today's live words, unchanged, with one change signed by the founder in
chat the same day: the heading **"Two things to confirm"** becomes
**"Three things to confirm"**.

### Not locked (the prototype's stand-ins)

The dashed "Prototype stand-in" boxes (the recording and Ideal Text
screens), the two invented project names, the country list and its order
(the live list comes from the policy), the prototype's pop-up notes, its
"Learning: on/off" chip, and the bar above the phone.

### The rules (as for the other locks)

- Build these screens exactly as the prototype shows. Do not change their
  layout, flow or wording, and add no element or string the prototype
  doesn't show. If a task seems to need one, stop and ask the founder in
  the Navigation Panel, with a clickable prototype of the change.
- The legal documents' text and versions come from the active policy, never
  from the prototype's excerpts.
- These screens are the processing boundary in front of the live loop
  (LIVE LOOP): a change here must keep a person able to agree and record.

### Amended the same day: the settings page (founder, ST1 A, 7 October)

The Data & consent page follows the **settings page prototype**:
<https://claude.ai/artifact/4jDJsvBAquMUgaGkJgHR76> (copy in
`docs/design/settings-page-2026-10-07.html`). From the founder's message:
"remove the support from the hamburger and add it to the settings page with
just an email to contact@willpowerlab.com; remove the community btn; when
you are on the page show it orange text light orange background not only
when you hover over it; when I am on the Privacy policy and terms pages, and
I click back I am brought back to the lounge and I should have been brought
to the settings screen".

- A **Support** card (title and contact@willpowerlab.com) between Your
  projects and Delete my account.
- Privacy Policy and Terms of Service opened from this page show **Back**
  and return here; opened from anywhere else they keep "Back home".
- The ☰ menu has no Support and no Community row; the row for the page you
  are on stays orange on light orange, not only on hover.
- "Support" and "Back" are signed (ST1 A).

### Amended 2026-10-15: the 3.6 consent screens (founder, N73)

Approved on the clickable prototype <https://claude.ai/artifact/YCM8rQKkkwA2HKb4UYajeo>
(version 19; copy in `docs/design/consent-screens-2026-10-15.html`): "this
looks perfect". It replaces the 2026-10-07 prototype as the reference.

- **Documents:** on a computer each opens in its own fixed-height window,
  only the text scrolls; the button is **Continue** (was "Done reading"),
  with **Back** under it.
- **Where do you live?:** Poland, then **United States (California)**, then
  the rest by name.
- **Three things to confirm:** "I am 18 or older. *", "I agree that
  WillpowerLab may process my recordings. *", then **Can we make the product
  so much better for you?** / "We'd train our feedback on your practice."
  with an underlined **Read more** in the same colour / the tick **Yes,
  make it so much better.** (no asterisk, no "Optional" label). **Agree and
  continue** / **Do not agree**; no Back on this step.
- **Before a Take** (only while training is off) and the **Help improve
  WillpowerLab** card: the same question, sentence and Read more.
- **Read more:** Privacy section 4a in a window, **Continue** to close.
- **Data & consent:** the WhatsApp card (Remove, with its confirm) and Stop
  sharing on a shared Take, in the words shown with dashed outlines.

### Amended 2026-10-18: one screen (founder, in chat)

Approved on the clickable prototype "Condensed Consent Screens"
<https://claude.ai/artifact/6v4vEhppupQc9LC2tzbD6H> (version 6; copy in
`docs/design/consent-screens-2026-10-18.html`, the "One screen" flow): "dev
it!". It replaces the first-time walk of 2026-10-07 and 2026-10-15 as the
reference. The founder's words in the same chat, verbatim: "dont ask where
do you live just a choose chountry is neough and make it *", "shorten that
too!" (the sentence above the button), "bring it back to the center",
"so there is no need for the screen that asks you before te take, cause if
you don't agree, you don't enter" and "remove that screen".

- **One screen instead of six.** Welcome, then one acceptance screen: the
  voice mark, the agreement text, the three documents as underlined links in
  one centred row (**Terms of Service · Privacy Policy · How AI is used
  here**, each with "read ✓" once opened), a dropdown reading **Choose your
  country \*** (Poland, then United States (California), then the rest by
  name; nothing preselected except the person's own earlier answer), the one
  tick **"I agree that WillpowerLab may process my recordings. \*"**, then
  **Agree and continue** / **Do not agree**. No heading, no Back.
- **The age and the Terms are accepted by the button**, as the agreement
  text says; the age tick is gone. The recordings tick stays its own tick.
- **The documents open in a window** (the whole screen on a phone, a window
  in the middle on a computer): title, version and **Continue** stay still,
  only the text scrolls. They never gate the button. The AI-notice exposure
  row is written when that window opens.
- **No training question on the screen, and no "Turn on the learning?"
  before a Take.** That screen is removed from the app. The Help improve
  WillpowerLab card on Data & consent stays until the Privacy Policy says
  otherwise (below).
- **Nothing was recorded** is unchanged; "Go back" returns to the screen
  and "Read the documents again" opens the Terms window on it.
- Fits a 390×844 phone and a computer without scrolling; on a 375×667 phone
  it scrolls by under 50 px.

**The words above the button are the policy's `agreement_copy`** and change
only with a policy republish. The founder's approved text, three paragraphs,
is in `legal/phase1-2026.1/copy/agreement-3.2.txt`. Until a policy carrying
it is published the screen shows agreement 3.1 in the same layout. The third
paragraph (anonymised words from practice help improve the feedback for every
speaker) can go live only together with a Privacy Policy and Terms that make
training on anonymised text part of the service (today's 4a makes it a
consent); that is a counsel question (21-counsel-questions-2026-10.md).

Training wording v4's "the third thing to confirm" (amendment of 2026-10-15)
no longer applies to the first-time screen.


**Amended 2026-10-21 (backend N111): two prototypes join this page.** The policy update prompt,
<https://claude.ai/artifact/GPRRXaivyrZE2UjrRZY93K> (version 2; the founder approved it on 15 October,
"yeah approved"), as unified with every Lounge ask, <https://claude.ai/artifact/CzVL6JWK85tZDVpU9JRtgY>
(version 2). The code already follows both (`PolicyUpdate.tsx`, and the Lounge's `LoungeTopUpCard.tsx`).

**Amended 2026-11-18 (backend N664): the newest consent is a hard gate.** When the canonical
authorization read says the current policy still needs acceptance, the ordinary consent screen occupies
the app until that exact policy is accepted. An older receipt no longer opens the Lounge behind a
dismissible update prompt. A policy change found while the app is open opens the same full consent screen;
the client never compares versions itself and a stale response always refetches the policy bytes.


### Amended 2026-10-26: Email and password (backend N190)

Approved on the clickable prototype <https://claude.ai/artifact/5tNVcdnq9PjkTyHHm9hzfT> (version 1; copy
in backend `docs/design/settings-email-password-2026-10-26.html`): "approved, implement it" (WIL-95).
Written in the present tense.

- **The card.** Data & consent has an **Email and password** card between Archived chats and Support:
  **Email** with the address and **Change**; **Password** with dots and **Change**.
- **Change email.** **New email** and, for an account with a password, **Current password**, then
  **Send link** / **Cancel**. A link goes to the new address and a notice to the old one, and the card
  says "We sent a link to {new}. Your email changes when you open it." Opening the link changes the email
  and brings the person back to the card, through sign-in on a browser without a session: "Your email is
  now {new}." Only the newest link works, for 24 hours, once.
- **Change password.** **Current password**, **New password** ("At least 6 characters"), **Confirm new
  password**, then **Update password** / **Cancel**, and **Forgot password?** under them. A change signs
  the person out on their other devices, sends a notice and says "Password updated." Forgot password?
  says "We sent a reset link to {email}."; the link opens Set new password, which works as it does from
  the login page and signs out everywhere.
- **No password yet.** An account that signs in with Google or LinkedIn reads "You sign in with Google."
  (or LinkedIn) with **Set a password**, which says "We sent a link to {email}. Open it to set a
  password."; its email form has no password field.
- **Refusals**, under the form: "Enter an email address.", "That is already your email.", "That email
  already has an account.", "That password isn’t right.", "Password must be at least 6 characters.",
  "Passwords do not match." Anything else, and a link that no longer works, is the page's "Couldn’t save
  that. Try again." (the second until the founder words it, N190 item 6).
- **The emails** are the prototype's five, in its words (backend `services/email_account_security.py`).
- **The log.** Every request, change and wrong password is a row in the backend's security log, with the
  time, the IP address and the device. The speaker never sees it.
- `/change-password`, which nothing linked to, is gone; the card replaces it.

### Amended 2026-10-26: the page is called Settings (backend N196)

The founder in the Claude Code chat: "in the hamburger change the data & consent to 'settings'", then, for the
page's title and the recording screen's line, "yes change it to “Settings”". Written in the present tense.

- The ☰ menu's row for this page reads **Settings**, orange on light orange while you are on it.
- In iPhone chat, Profile shows this same **Settings** link directly above the language section with the other account actions (N756).
- Opening **Settings** from an open conversation keeps the page in view. Browser Back returns to the conversation.
- The page's title reads **Settings**, and so does the link to it on the screen for an account being deleted.
- The recording screen's line after the consent was withdrawn reads "Recording is off because you withdrew your
  consent. You can turn it back on in Settings."
- The address stays `/account/data-consent`; the documents already accepted keep their words. Where this page says
  "Data & consent" above, it means this page.

### Amended 2026-10-26: the WhatsApp card names the booked call (backend N207)

The founder in the Claude Code chat, choosing "Change the words": the booking form asks for no WhatsApp number,
and a booked call's reminder goes to the number saved on the account, so the card says so. Written in the present
tense.

- With a number saved, the WhatsApp card reads "We message {number} when your coach’s feedback is in and 10
  minutes before a booked call." Remove, its confirm and the card without a number stay as they are.

### Amended 2026-10-27: Personal answers in your plan (backend N211)

Approved on the clickable prototype <https://claude.ai/artifact/3GtUo7eVdf9SAhZQCDsTR7>:
"approved as drawn".

- N739 retired the practice Plan and its consent prompt. **Saved personal answers** remains available in Data & consent for speakers with a prior grant. Its confirmation deletes the stored personal answers through the existing withdrawal flow. The confirmation appears after successful deletion.

### Amended 2026-10-27: WhatsApp as a way in (backend N214)

The founder in the Claude Code chat, on the clickable prototype <https://claude.ai/artifact/Dcf2FCyDs5c4Pb7BJc7oZ7>:
"Add it in Settings first", then, for the row, "use these words". Written in the present tense.

- **The row.** The Email and password card has a third row, **WhatsApp**. Off: "Sign in with your WhatsApp number
  too." and **Add**, which opens **Your WhatsApp number** with **Send code** / **Cancel**, then "Enter the code we
  sent you on WhatsApp" with **Continue** / **Cancel**, **Resend code** (after a minute) and **Use a different
  number**: the WhatsApp sign-up's words. A number without its country code gets the Lounge's line, a wrong code
  "That code didn't work. Try again.", anything else the page's "Couldn’t save that. Try again." On: "You can sign
  in with WhatsApp at {number}."
- **When it shows.** Once WhatsApp sign-in is on (`NEXT_PUBLIC_WHATSAPP_SIGNIN`), and always for an account that
  already signs in with WhatsApp.
- **A WhatsApp account.** No email row until it has an email, and no password row either, since its links go by
  email. The email comes from booking a call (the booking form's **Email**, "We'll send your calendar invite
  here."): it becomes the account's when its owner opens the "Confirm your new email" link, and the card then has
  its Email row, and a Password row that reads "You sign in with WhatsApp." with **Set a password**.
- The number added here is also the number the messages go to (backend N230, 28 October 2026: one number,
  checked once with the code, wherever it is first given).

### Amended 2026-10-28: the number field (backend N230)

Approved on the clickable prototype <https://claude.ai/artifact/W9JkYyK3pkwcurNd4itZwR>: "The design is great
too. Please implement it." Written in the present tense.

- **Everywhere a WhatsApp number is asked** (the WhatsApp sign-up and sign-in, this card's WhatsApp row, the
  Lounge's ask): the flag and the code first, then the number. Poland is chosen at the start, for everyone.
- **The list.** A tap on the flag opens it: Poland, then the United States, then every country A to Z, with
  **Search country or code** at the top, which finds a country by its name ("pol"), its code ("+44" or "44") or a
  short name ("uk", "usa"); **Cancel** closes it. Nothing found: "No country matches “{text}”."
- **Typing.** A full number pasted with + picks its country; a leading 0 is dropped; spaces appear as you type.
  **Send code** lights up only when the number is long enough for its country; too long: "That's too long for
  {country}. Check the country."
- **One number.** Wherever a number is first given, a code on WhatsApp proves it once; then it gets the messages
  and signs in with WhatsApp. A number another account already signs in with is refused: "That number already has
  an account." (backend N235).

### Amended 2026-10-28: the sign-up and sign-in pages open on the number (backend N232)

Approved on the clickable prototype <https://claude.ai/artifact/AsGCCSUvSDXQ8JiXzVGw8a>: "go, build both pages".
Written in the present tense.

- **Both pages:** the logo, with no line under it; the number field; one orange button, **Sign up with WhatsApp**
  or **Sign in with WhatsApp**, with the WhatsApp logo in white. Under "or", three small buttons of one size,
  **Email**, **LinkedIn** and **Google**, with their logos in black and white.
- **Sign-up:** the code, then "What should we call you?" with "Will and your coach use it." under it; the terms
  line under everything; "Already have an account? Sign in". **Email** opens **Sign up with email** (name, email,
  password and the terms box, as before).
- **Sign-in:** the code, then in, with no name step; "Don't have an account? Sign up". **Email** opens **Sign in
  with email** with **← Back**, the email and password, and **Forgot password?**. A number with no account gets
  "No account signs in with this number. Sign in another way, or sign up with WhatsApp."
- With WhatsApp sign-in switched off (`NEXT_PUBLIC_WHATSAPP_SIGNIN=false`), both pages are as before N232.
- **What the number is for** (backend N238): the sign-up page says nothing of its own. The Terms of Service and
  the Privacy Policy say that the number someone signs up or signs in with is also the number the messages go to.

### Amended 2026-10-29, again 2026-10-30: the welcome and its example (backend N273, N277, N279)

Approved on the clickable prototype <https://claude.ai/artifact/MVyWmdoWUqisttfkW8qb8D>: "OK", then
"go and build it" (N277); version 16, "You have my okay" (N279). (N277 which replaces N273's line and example; N273's prototype
<https://claude.ai/artifact/VqrCoZ3ddRkkiSayMfnTJp> is history).

- **Under the name**, two paragraphs, each broken in two: "Great presentations aren’t about slides. /
  They’re about a dream and the guts to deliver it." and "You bring the dream. / We’ll help you sound
  brave until you are." On the landing and the in-app welcome, which are one composition. The
  2026-07-17 honest-positioning rule does not bind this line (N277).
- **Enter the lab**, then **See an example** with a small orange play mark. "Read blog posts" is gone:
  the posts sit right under the welcome.
- **See an example** opens over the whole page, with a ✕ at the top right that goes back. Its first line,
  level with the ✕, is **An example**. Then the founder's own Take, shared with his consent, as the walk
  draws it: his clip (`public/examples/founder-take-said.mp3`) and its words, "“All around actors, their
  costumes, all that was really great.”"; the walk's "That was good. But what if you said it more like
  this?" with **AI version of your voice** and its clip (`public/examples/founder-take-ai.mp3`); the tempo
  step's slow line, "That part slowed down, with long pauses. 🐢 Let's try a little game.", and "Tell me more
  about the actors, and keep the ball in the green."; and the Sniper (the pace scale), on a set pace that leans
  slow and then settles in the green, since the page has no microphone. **Try it with your talk** does what Enter the lab does. Nothing is agreed, recorded or sent.
- **The clips come first** (N279). On open only the founder's play button moves: a ring breathes out of it
  and its waveform ripples once. Playing it moves the ring to the AI clip's button. The Sniper rests, faded,
  until the AI clip ends, then wakes and plays; a tap on it wakes it too.
- Nothing after the welcome changes.

### Amended 2026-11-03: the ☰ menu, redesigned (backend N367)

Signed in, the menu is a card under the ☰ with, top to bottom: your circle,
name and email; **Settings**; **Tokens** with the balance and its date, opening the Tokens
page on the web and in the iPhone app alike (backend N495; in the app that
page is titled "Tokens", shows what things cost and the recent activity at
once, and has no plans and no way to buy, backend N365 item 1; no button
asks for prices or a way to buy); discovered products and Life Panel rows for the few
who have them (the coach's Training corpus row left for the CEO panel,
backend N416, and the admin pages are gone, N778); a thin line; **Sign out** in red.
Each row has a 36px icon in the iPhone Settings style. Lab is gone from the
lab's menu (the logo goes home); signed out, on the blog, the menu is Lab and
Log in as before. The old personal-chat **Copy my link** control is retired;
product-sharing links in chat/model builders remain in their own flows and are
not app admission. The top row opens your profile (backend N366, /profile).
The design: the locked prototype "One bar", version 12
(<https://claude.ai/artifact/2v8jSi91F157WFR8tjX5E1>).

In the signed-in chat workspace, the account menu opens upward from the
bottom of the shared sidebar. Settings opens the same Data & consent page
(N671).

### Amended 2026-11-04: by invitation (backend N471)

Approved on the clickable prototype "Invite-Only Entry"
<https://claude.ai/artifact/HSELYXuS99xctnHRVBo1e4>: "go with B!", "words are signed", and the
simplification audit of version 13 taken. WillpowerLab is for signed-in members; a person's link is
the only way in.

- **The first page, design B, in the iPhone app** (`src/components/invite/InviteLanding.tsx`; on the web, `/` is the
  demo since N826, below):
  **Sign in** in the top corner; the breathing mark; **WillpowerLab**; **See an example** right under the
  name (the two paragraphs of N277 are gone from this page: "you can remove it"); the link field; and
  **No link yet? Join the waitlist** under it. **Enter the lab** is gone from this page. **See an example**
  opens the example's own page, `/example-drill` (N821 to N824, below). The iPhone app opens on this page
  (was: on sign-in); the server knows the app by its user agent, so the demo never shows there (N826).
- **The link field** (`LinkField.tsx`) is drawn as the message field of Will's chat: rounded, a thin border
  that turns orange while you type, 15px, the hint **Paste your link**, and the send arrow inside it only once
  something is typed. A link that opens goes to the join page (`/c/<token>`); anything else shows **This link
  doesn’t work. Ask whoever sent it for a new one.** under the field.
- **The waitlist** (`/signup?waitlist=1`): **Join the waitlist with:** and one button per way, named by its
  brand, in the signed order: Google, LinkedIn, WhatsApp, Email; in the iPhone app Apple's own button comes first, with Apple's own
  words, as Apple's rules ask (on the web there is no Sign in with Apple).
- **You’re on the waitlist** (`WaitingScreen.tsx`), every time a waiting account opens the app: the line
  **If we say yes, we’ll email a link to {email}.** and the link field.
- **Members only** (`MembersOnly.tsx`, around `/chat`): signed out, the app goes to the first page (a deep
  link such as the coach's feedback goes to sign in and back); a waiting account sees the waitlist; a member
  gets the app as before. There is no guest path.
- **The in-app welcome** (`WelcomeConsent.tsx`), the first step of the consent screens for a new member, stays
  as it is, with its two paragraphs and **Enter the lab**, which opens the acceptance screen.

### Amended 2026-11-04: "Open to the dump screen" (backend N507 item 2)

- **One row on the Data & consent page** (`DumpScreenCard.tsx`), after
  WhatsApp: **Open to the dump screen**, the line **First thing when you open
  the app.** (signed, backend N522 item 3; was "…, at most once an hour.")
  and a switch. Off by default; kept on the
  device. Shown only while the ring row `dump_screen` is on for the person.
  N507 item 2 is the founder's OK for this one row. The screen it opens:
  [`principles.md`](principles.md) T.

### Amended 2026-11-09: "Matching by how you speak" (backend N465, N559 item 6)

- **One card on the Settings page** (`SpeakingMatchCard.tsx`), after
  Personal answers in your plan, as the signed prototype
  <https://claude.ai/artifact/CKYJznNCva7EPmHtCkNQMS> draws it (screen 5;
  N465 item 2 joins it to this page): **Matching by how you speak**, "On.
  Will uses your pace, your pauses and how you build an answer to choose
  your practice buddies. Nobody sees it, you included." and **Turn off**.
  Turn off asks first in the card: **Turn off matching by how you speak?**,
  "We delete what Will learned from how you speak. Your buddies stay.",
  **Cancel** and **Turn off**. Once the backend has turned it off and
  deleted what Will learned from how they speak (their chats, Takes and
  feedback stay), "Off. We deleted what Will learned from how you speak."
  and **Turn on**. A failure says the page's own "Couldn’t save that. Try again."
  and leaves it as it was. Every word is N465's, signed.
- **Shown only** while matching by how people speak is switched on at all
  (`GET /v2/me/speaking-match` answers `available: true`, the backend's
  `TAKE_MATCH_SKILLS`) and the person has it on, or has just turned it off
  here. Off by default (N463 item 2): someone who never said yes sees no
  card, because the signed off line says something was deleted; a line for
  them waits for the founder's words (§3).

### In the iPhone app: no footer, 44-point taps (backend N674)

- **No website footer in the app** (item 1). "WillpowerLab 2026 · EN/PL ·
  About us · Blog · Privacy" is left out inside the iPhone app (the server
  reads the app's user agent, so it never flashes); on the website it stays.
  The language follows the iPhone's own. The menu (☰) carries **About us**,
  **Blog** and **Privacy**, the footer's own words and pages, in the app only,
  under the rows above.
- **44-point tap targets** (item 2) on the first page and on Sign in:
  **Sign in**, **No link yet? Join the waitlist** and **Sign up** each get an
  invisible tap area of at least 44 points around the same words. Nothing on
  screen moves.

### The example's own page, `/example-drill`, and the web landing (backend N821 to N824, N826)

Asked for by the founder in the Claude Code chat, 16 December 2026, as the example "as a separate page only with
this example" (N821). Rebuilt on 17 December 2026 as a demonstration (N823), then for tutors, big and simple
(N824): "your students will see it in the app, in the simple chat ... make it like 1, 2, 3"; "make it as for a
12 years old"; "max. 3 sizes of fonts".

- **The web landing, `/`, is this page exactly** (N826: "just exactly the demo page should be the landing page, no
  CTA there for now"): no **Sign in**, no link field, no **Join the waitlist**, no call to action. Signed-in visitors
  still go to their chats, and a first visit is still counted (N271). `/example-drill` stays live, `/example` forwards
  to it, and `/` is the canonical address.
- **`/example-drill`** (`src/app/example-drill/`), public, on the web and in the iPhone app. "See an example" on
  the first page opens it. One column, no wordmark or logo; the site's footer stays.
- **Three type sizes only:** 38 px for the title, 26 px for the steps and the questions, 20 px for everything
  else. The players' timers are hidden on this page, since they would be a fourth.
- **The top:** **Your students see this in a simple chat app**, then "This is a demo. Press play and listen."
- **A chat screen,** with a blank picture and **Your name** in its header, holds three numbered steps:
  - **1 Drill: Feedforward**, "Hear your voice at its best. Then copy it." **Flat voice**: three grey crosses
    (Stays on one note; Stops and starts; Sounds unsure, or even shaky) and the founder's clip in a grey player.
    **Charismatic voice**: three orange ticks (Goes up and down; Flows without long stops; Sounds sure and
    alive), **AI version of your voice**, and the AI clip in an orange player. The first two signs on each side
    describe the clips as measured; a new clip needs new signs. The play buttons call in turn (his first, then
    the AI clip's), shared with the in-app welcome's overlay through `useExampleCalls`.
  - **2 Extra drill: Voice feedback**, "When you talk, the ball moves with your speed. Keep it in the green.",
    the Sniper on a set pace, then "Here it's just an animation. The ball moves on its own." It rests until it
    comes into view, the AI clip ends or it is tapped.
  - **3 Coach video**, no words: until a coach records one, a 6-second mock
    (`public/examples/coach-video-mock.mp4`), marked **MOCK** and reading "Your video here".
- **Three questions,** closed until tapped: **Does it work?**, **Is my students' voice private?** and **What do
  I get as a tutor?** The science stays within the evidence (SPEC §9.3, N527 item 2): most self-modelling studies
  were with children and teens, and the biofeedback studies used breathing and heart rate. Privacy says this page
  is a demo and describes the real app; it names the one exception, ElevenLabs for the AI voice, which a student
  can skip. The tutor answer gives 5 to 10 videos recorded once, a monthly subscription, and the planned price:
  free for now, later around 20 to 35% of the tutor's subscription income or a fixed price, "Nothing is set yet".
  Not built (N824): the tutor's name on the app, tutor subscriptions and their price, the coach's videos; and the
  speaker loop still uploads and transcribes Takes until N812 and N813 remove it.
- **The words** are in `src/app/example-drill/exampleDrillCopy.ts`, approved by the founder on the page's
  screenshots, 17 December 2026: "Ship this version".

## 2. In flight

One line per piece of work: `item · what it is · the rules it touches · where it stands · PR`. The session
doing it fills its line in its PR and deletes the line when the work is merged (the change goes to §6).

- **One "Messages" place** · on Data & consent: WhatsApp on or off with the number, email on or off, practice reminders on or off with their time, in place of the WhatsApp card, the email's unsubscribe links and the reminder in "Change your plan" · Data & consent · decided (backend N189), drawn later (backend N338 item 4) · BE #1360

## 3. Still open

- **The card for someone who never turned it on.** "Matching by how you
  speak" shows only to someone who has it on (or just turned it off): the
  signed off line, "Off. We deleted what Will learned from how you speak.",
  is untrue for someone who never said yes. Drafted for the founder's OK
  (Never 4): "Off. Will doesn't use how you speak to choose your practice
  buddies." with "Turn on". Until then the opt-in is the ask in Will's chat
  (N465 item 1), not built.

- **§1 in the present tense.** §1 is the lock as written, with its amendments after it. The next change to
  this screen rewrites the part it touches in the present tense, the way the walk's page did (backend N107).

## 4. Where it lives

Frontend, guarded by `scripts/flow-pages.txt` (a change must change this page):

- `src/components/willab/Phase1AcceptanceFlow.tsx`
- `src/components/willab/WelcomeConsent.tsx`
- `src/components/willab/WelcomeExample.tsx` — "See an example" (N273, N277), with its two clips in `public/examples/`.
- `src/components/willab/PolicyUpdate.tsx`
- `src/app/account/data-consent/page.tsx`
- `src/components/account/`
- `src/components/legal/LegalBackLink.tsx`
- `src/components/AppMenu.tsx`
- `src/lib/appMenuLinks.ts`
- `src/lib/legal/dataConsentCopy.ts`
- `src/lib/legal/deleteAccountCopy.ts`
- `src/lib/legal/acceptanceSteps.ts` — the acceptance screen's steps ("Agree and continue", "Choose your country") (guarded since N111).
- `src/components/willab/Phase1AcceptanceGate.tsx` — the gate that shows the acceptance screen (guarded since N111).
- `src/components/willab/Mlc2FounderConsentGate.tsx` — the founder's consent gate (guarded since N111).
- `src/components/willab/ConsentAsk.tsx` — a consent ask: the training yes and the share choices (guarded since N111).
- `src/components/legal/PublishedPolicyText.tsx` — the published policy text in its window (guarded since N111).
- `src/components/invite/` — by invitation (N471): the first page, the link field, the waiting screen, members only and their words.
- `src/app/example-drill/` — the example's own page and its words (N821, N823, N824); its mock coach video is `public/examples/coach-video-mock.mp4`.
- `src/app/page.client.tsx` — the landing's shell: signed-in visitors go to the app; on the web it shows the demo (N826), in the iPhone app the first page (N471).

Backend (`wilplus/backend-cursor`): the lock file this page replaces, [`docs/FOUNDER-LOCK-consent-screens-2026-10-07.md`](https://github.com/wilplus/backend-cursor/blob/main/docs/FOUNDER-LOCK-consent-screens-2026-10-07.md) (history).

## 5. Prototypes

Every prototype link in §1, in the order it first appears:

- <https://claude.ai/artifact/TuMKSE2BH364ZQ1Eq4UMdd>
- <https://claude.ai/artifact/4jDJsvBAquMUgaGkJgHR76>
- <https://claude.ai/artifact/YCM8rQKkkwA2HKb4UYajeo>
- <https://claude.ai/artifact/6v4vEhppupQc9LC2tzbD6H>
- <https://claude.ai/artifact/GPRRXaivyrZE2UjrRZY93K>
- <https://claude.ai/artifact/CzVL6JWK85tZDVpU9JRtgY>
- <https://claude.ai/artifact/5tNVcdnq9PjkTyHHm9hzfT>
- <https://claude.ai/artifact/MVyWmdoWUqisttfkW8qb8D>
- <https://claude.ai/artifact/VqrCoZ3ddRkkiSayMfnTJp>
- <https://claude.ai/artifact/HSELYXuS99xctnHRVBo1e4>
- <https://claude.ai/artifact/CKYJznNCva7EPmHtCkNQMS>

## 6. Changes

- 2026-12-11 · N792 · the AI models consent page (`/account/model-improvement`, `ModelImprovementConsent.tsx`) is deleted with the AI models; data consent stays
- 2026-11-25 · Isolated local baseline prototype (N697) · `Phase1AcceptanceFlow` accepts an explicit local transport while retaining its existing production actions by default. The local entry shows the same stored policy bytes, country choice and independent recording-consent tick, sends the same hashes through the normal processing-authorization endpoints, and rereads authorization before mounting the recording flow. The development bridge holds only the isolated founder test profile's credential on the server. The signed-in pilot entry checks the backend grant before mounting this same consent flow and uses the ordinary signed-in transport (N703). Founder-Approved: baseline app prototype requested in the valence recogniser chat and relayed to general design, 25 November 2026.

One line each, newest first: `date · N · what changed · PR`.

- 2026-12-17 · N826 · the web landing `/` is the demo page exactly, with no **Sign in** and no call to action; `/example-drill` stays live and `/example` forwards to it; the iPhone app keeps the first page by invitation. Was: the first page on the web too, with the three newest blog posts under it · BE (N826 log), FE (this PR)
- 2026-12-17 · N824 · `/example-drill` shows tutors the chat their students see: **Your students see this in a simple chat app**, three numbered steps in a chat screen (the feedforward drill with a flat voice in grey and a charismatic voice in orange, each with three signs; the voice feedback drill, said to be an animation; a coach video with no words), three type sizes, and plain answers with a planned price. Was: a demonstration with section titles, notes in small type and "about 30 short videos" · BE (N824 log), FE (this PR)
- 2026-12-17 · N823 · `/example-drill` becomes a plain demonstration: **Demonstration only** and **How the voice drills work** at the top, the feedforward drill (before, after), the voice feedback drill (the Sniper, animated), a coach's video (a mock for now) and three closed questions. Was: the notes beside the example, "Why these two", the walk's line and the slow tempo lines, and **WillpowerLab** at the top · BE (N823 log), FE (this PR)
- 2026-12-16 · N822 · `/example-drill` ends with "Why these two": its **Try it with your talk** is gone, and so is the first page's focus on `/#link`, which only that button used. The in-app welcome's overlay keeps its own · BE (N822 log), FE (this PR)
- 2026-12-16 · N821 · the example gets its own page, `/example-drill`, with the steps on the left (what to tap, what you hear), the intonation and pacing drills on the right, and "Why these two" under it; "See an example" on the first page opens it, and its "Try it with your talk" comes back to the focused link field. Was: the example opened over the first page (N277). The in-app welcome keeps its overlay · BE (N821 log), FE (this PR)
- 2026-11-23 · N678 item 2, N680 · dark mode, colours only: each hard-coded colour on these screens gets its dark value beside it (white surfaces to the raised near-black, black ink to the dark ink, black buttons to the white main button, greys, washes and coloured words lifted to read on black). Light mode is byte-for-byte as before, and dark shows only in the iPhone app with dark_mode on (app 1.1). No layout, flow or word changes · FE (this PR)
- 2026-11-23 · N674 items 1 and 2 · in the iPhone app the website footer is left out and the menu carries About us, Blog and Privacy; Sign in, the waitlist link and Sign up get 44-point tap areas, nothing on screen moving · FE (this PR)
- 2026-11-18 · N664 · an `acceptance_required` status, including a newer policy after an earlier receipt, always opens the ordinary full consent screen and blocks normal app use until the current policy is accepted; a known mid-session refusal blocks synchronously before the policy read completes and remains blocked through a read failure, hiding and making the mounted app inert while the consent screen occupies the document's top layer · BE/FE (this PR)
- 2026-11-16 · founder approval · the acceptance gate fails open when its retired authorization endpoint rejects, so a missing legacy consent route cannot strand the signed-in app on a loading or error screen; the current admission boundary remains unchanged (`Phase1AcceptanceGate.tsx`) · FE (this PR)
- 2026-11-16 · the shared menu no longer exposes the legacy personal-chat invitation control; the fixed early-coach admission URL and product-sharing links remain · FE (this task)
- 2026-11-09 · N465, N559 item 6 · §1: the signed card "Matching by how you speak" after Personal answers in your plan: On with Turn off, the ask in the card, Off with Turn on; Turn off deletes what Will learned from how you speak (`SpeakingMatchCard.tsx`, `getSpeakingMatch`/`setSpeakingMatch` in `takeMatches.ts`, BFF `/api/v2/me/speaking-match`). Shown only while `available` and on; nobody sees it today (`TAKE_MATCH_SKILLS` unset) · BE N559 (wilplus/backend-cursor#1861), FE (this PR)
- 2026-11-09 · N401 items 6, 7 · the sign-up and sign-in pages: "Microsoft" beside Google under "or" (Supabase's Azure provider, asking for the email; the one restart on a refused replay, as the others), the four small buttons two by two; hidden until the founder turns the Azure provider on in Supabase and sets `NEXT_PUBLIC_MICROSOFT_SIGNIN=on` on Vercel (`MicrosoftAuthButton.tsx`, `OtherWays.tsx`). The backend calls it "Microsoft" · BE (Microsoft name), FE (this PR)
- 2026-11-05 · N567 · §1 the ☰ menu: Copy my link opens "Add someone to chat with", the sheet the list's "+" opens, with its switch for the website (customer-requests.md B8). Was: it copied the link at once and said "✓ Copied" (N367) · BE, FE (this PR)
- 2026-11-06 · N540 item 1 · The Data & consent row "Open to the dump screen" shows only in the iPhone app; a browser has no dump screen, so no row (`DumpScreenCard.tsx`). Its words are unchanged · BE N540 (#1797), FE (this PR)
- 2026-11-05 · N522 item 3 · The Data & consent row's line: "First thing when you open the app." Was: "First thing when you open the app, at most once an hour." The dump screen now opens first on every open · BE #1765, FE (this PR)
- 2026-11-04 · N495 · §1: in the iPhone app, Tokens opens the Tokens page (balance, what things cost, recent activity; no plans, no way to buy, no button to ask for prices). Was: the row showed the balance and opened nothing (N367 item 2) · FE (this PR)
- 2026-11-04 · N507 · §1: one row, "Open to the dump screen" with its line and a switch, off by default, after WhatsApp (`DumpScreenCard.tsx`) · FE (this PR)
- 2026-11-04 · N505 · "See an example": the button at the bottom keeps 8px above and below (the Feedback walk page's J9); was 12px above and 20px below (`WelcomeExample.tsx`) · BE, FE (this PR)
- 2026-11-04 · N471 · §1: by invitation. The first page is design B on the web and in the iPhone app (Sign in, the mark, the name, See an example, the link field, No link yet? Join the waitlist; Enter the lab and the two paragraphs leave this page); the waitlist page; You’re on the waitlist; members only around `/chat`, no guest path. The in-app welcome stays · BE (membership), FE (this PR)
- 2026-11-03 · N416 · §1: the coach's Training corpus row leaves the ☰ menu; the corpus opens from the CEO panel ([`coach-panel.md`](coach-panel.md) H1). Was: a coach-only row to /coach/corpus · FE (this PR)
- 2026-11-03 · N367, N196, N365 · §1: the ☰ menu, signed in: you, Copy my link, Settings, Tokens, Sign out (was: the email, Lab, Settings, Tokens, Log out); iPhone-Settings icons; Tokens opens nothing in the iPhone app; "Sign out" replaces "Log out" · FE (this PR)
- 2026-11-02 · N203, N204 · §2: "The plan's questions after the acceptance" closed: built with the plan, ring 5 (since 27 October 2026). "Agree and continue" opens the Lounge, which reads the plan as it opens and begins its questions for a new speaker the ring row `plan` reaches, the empty Lounge's button held meanwhile ([`the-plan.md`](the-plan.md) A1, B1). Was: listed as decided (backend N136, N146), not built · docs (this PR)
- 2026-11-02 · N338 · §2: one "Messages" place (N189 item 6) waits; it is drawn later · docs (this PR)
- 2026-10-30 · N286 · the policy update's grey bubble in the Lounge takes the chat's bubble shape (feedback-walk-and-chat.md J6): no hard top-left corner, drawn in only where it meets another grey bubble · FE (this PR)
- 2026-10-30 · N279 · the example: the walk's slow tempo line and a slow set pace; "…until you are." without the 😏; on open only the founder's play button calls, then the AI clip's, and the Sniper rests until the AI clip ends (`WelcomeExample.tsx`, `WelcomeConsent.tsx`, `globals.css`). Was: the fast line, the 😏, and the Sniper moving on open · BE #1511, FE (this PR)
- 2026-10-30 · N277 · the welcome: two paragraphs under the name; "Read blog posts" goes; "See an example" opens over the whole page with the founder's own clip and words, the AI version of his voice, the tempo lines and the Sniper on a set pace (`WelcomeConsent.tsx`, `WelcomeExample.tsx`, `public/examples/`). Was: N273's description and a written example with its Ideal Text and feedback · BE #1509, FE (this PR)
- 2026-10-29 · N273 · the welcome says what you get: the page's description under the name, and "See an example" opening one example with "Try it with your talk" (`WelcomeConsent.tsx`, `WelcomeExample.tsx`). Was: "Public speaking excellence tool." and nothing to show · BE (N273 log), FE (this PR)
- 2026-10-28 · N238 · the sign-up page gets no line of its own on what the WhatsApp number is for; the Terms and the Privacy Policy say it gets the messages too · BE #1449, FE (this PR)
- 2026-10-28 · N235 · a number another account signs in with gets "That number already has an account." in this card's WhatsApp row · BE #1446, FE (this PR)
- 2026-10-28 · N232 · the sign-up and sign-in pages open on the WhatsApp number with one orange button; Email, LinkedIn and Google as three small black-and-white buttons under "or"; no line under the logo; "Will and your coach use it." under the name · BE #1441, FE (this PR)
- 2026-10-28 · N230 · the number field shows the country by its flag (Poland, then the United States, then A to Z, with search); the number added in this card's WhatsApp row gets the messages too · BE #1438, FE (this PR)
- 2026-10-27 · N214 · the Email and password card's WhatsApp row: Add, the number and the code; on, "You can sign in with WhatsApp at {number}."; a WhatsApp account's card has no email or password row until it has an email · BE #1420, FE (this PR)
- 2026-10-27 · N211 · the card "Personal answers in your plan" between Help improve WillpowerLab and WhatsApp: on and off, off asks first and deletes the personal answers; hidden until the backend's switch is on · BE #1416, FE (this PR)
- 2026-10-26 · N207 · the WhatsApp card names the booked call: "We message {number} when your coach’s feedback is in and 10 minutes before a booked call." · BE #1391, #1395, FE (this PR)
- 2026-10-26 · N196 · the page is called Settings: the ☰ menu's row, the title and the recording screen's line · BE, FE
- 2026-10-26 · N190 · Email and password on Data & consent: change email with a link, change password, Forgot password? and Set a password, the security log; `/change-password` goes · BE, FE
- 2026-10-26 · docs audit · the pointer to CLAUDE.md's "Design lock" section names its history copy; no rule changed · —
- 2026-10-21 · N111 · the policy update prompt and every Lounge ask, unified (both version 2), join §1 and §5, out of §3; the page also guards the consent files it missed (§4) · BE, FE
- 2026-10-21 · N107 · this page replaces backend `FOUNDER-LOCK-consent-screens-2026-10-07.md` as the place the rules live; the lock stays as history · BE #1241, FE #928

- 2026-12-04 · N757 · Open each chat’s data controls and the archive from the chat sidebar. Introduction and Take recording use the existing consent gate.

- 2026-12-13 · N805 · Settings opens Archived chats on demand. Restore and deletion keep their existing controls and confirmations.
