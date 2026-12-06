/* -------------------------------------------------------------------------- */
/*  THE DEFAULT DECK (three structural slides for a deckless speech)           */
/*  same message: "this is the mock presentation that should always be there   */
/*  if someone did not upload their own presentation").                        */
/*                                                                            */
/*  WHY THIS IS AN F1 PIECE, not a nicety. The whole pipeline is defined per   */
/*  SLIDE: words are bucketed to the slide on screen when they were spoken,    */
/*  takes are ranked slide by slide, and the best version of each slide is     */
/*  assembled into the speech. A deckless recording has no buckets — there is  */
/*  nothing for the ranking to compare across takes, because "the same slide,  */
/*  said again" is undefined. Giving every speaker three slides to click       */
/*  through means the 1:1 word→slide segmentation is ALWAYS defined, for every */
/*  user, from their first take.                                              */
/*                                                                            */
/*  It is a real deck, not a placeholder: the speaker advances it while        */
/*  recording exactly as they would their own, so the timeline it produces is  */
/*  the same shape the uploaded-deck path produces. Nothing downstream needs   */
/*  to know which kind of deck it was.                                        */
/*                                                                            */
/*  These rows are the saved slide context. The recorder displays the short */
/*  headings in recordingCopy.ts.                                            */
/* -------------------------------------------------------------------------- */

export interface DeckSlide {
  title: string;
  /** Free text; newlines read as bullets — the same shape an uploaded deck's
   *  slides take in `intake_context.slides`. */
  body: string;
  /** Canonical visual for this deckless slide. The text stays deterministic
   *  and is layered by the app rather than baked into generated artwork. */
  artworkSrc?: string;
}

/* The rule lands on its OWN line in every slide; `bulletLines` splits on
 * newlines. */
export const DEFAULT_DECK: readonly DeckSlide[] = [
  {
    title: "Opening",
    artworkSrc: "/presentation/default-deck/opening.jpg",
    body: "What you'll talk about, in one line.",
  },
  {
    title: "Main points",
    artworkSrc: "/presentation/default-deck/main-points.jpg",
    // Drawn as three numbered tiles (MockPresentationSlide).
    body: "1\n2\n3",
  },
  {
    title: "Summary",
    artworkSrc: "/presentation/default-deck/summary.jpg",
    body: "What you said, and what's next.",
  },
];

/* GOLDEN_THREAD lived here — the deck-level line printed under the three
 * slides. Deleted with the recording-screen respec (founder 2026-08-11, §6):
 * the screen you look at mid-sentence carries the slide and the controls,
 * nothing to read about the deck. The three slides still carry the rules
 * themselves, in their own bodies. */

/** A served PDF is the speaker's deck even when extraction returned blank
 * pages. A regular Take without a PDF uses the structural deck; saved text
 * rows can be the topic or a transcript. Only guided recording flows supply
 * their own question slides without a PDF. */
export function deckForRecording(
  slides: readonly DeckSlide[] | null | undefined,
  presentationRef?: string | null,
  { showPromptSlides = false }: { showPromptSlides?: boolean } = {},
): { slides: readonly DeckSlide[]; isDefault: boolean } {
  const supplied = slides ?? [];
  if (presentationRef) {
    // The extraction endpoint normally returns one row per PDF page, including
    // image-only pages. Keep every row and its index. The one-page fallback is
    // defensive for legacy records that retained the served PDF but lost the
    // extraction metadata; it is still more truthful than showing a mock deck.
    return {
      slides: supplied.length > 0 ? supplied : [{ title: "", body: "" }],
      isDefault: false,
    };
  }
  if (showPromptSlides) {
    const prompts = supplied.filter((slide) => slide && (slide.title.trim() || slide.body.trim()));
    if (prompts.length > 0) return { slides: prompts, isDefault: false };
  }
  return { slides: DEFAULT_DECK, isDefault: true };
}

/** The stand-in deck, recognised by its own words. A deckless Take ships the
 *  default deck's three slides as plain `{ title, body }` rows (that is what
 *  gives its words their buckets), and the project's saved setup hands those
 *  rows back for the next Take. Read as the speaker's own typed slides they
 *  lost their artwork and their name, so Take 2 was recorded against a
 *  different-looking deck than Take 1 (founder 2026-10-16). The rows are the
 *  stand-in deck when they say exactly what it says, slide for slide. */
export function isDefaultDeckText(slides: readonly DeckSlide[]): boolean {
  if (slides.length !== DEFAULT_DECK.length) return false;
  return DEFAULT_DECK.every(
    (d, i) =>
      slides[i].title.trim() === d.title.trim() &&
      slides[i].body.trim() === d.body.trim()
  );
}
