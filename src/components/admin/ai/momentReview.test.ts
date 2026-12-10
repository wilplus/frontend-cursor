/*
STORY    As the founder, I want the fragment handles to keep a real slice of the moment, so that confirming it saves the range I hear.
OUTCOME
  O1  A handle stops 0.2s short of the other, and stays inside the moment.
  O2  The timestamp is the range in minutes, seconds and tenths.
PROVES   O1 -> "the handles keep a gap and stay inside the moment"
         O2 -> "the stamp matches the fragment screen"
*/
import { describe, expect, it } from "vitest";
import { cardsAfterEasierWord, fragmentStamp, openingCards, trimFragment } from "./momentReview";

describe("the fragment handles", () => {
  it("keeps a gap and stays inside the moment", () => {
    expect(trimFragment("start", 4, { from: 1.3, to: 4 }, 5.3)).toEqual({ from: 3.8, to: 4 });
    expect(trimFragment("start", -1, { from: 1.3, to: 4 }, 5.3)).toEqual({ from: 0, to: 4 });
    expect(trimFragment("end", 1.3, { from: 1.3, to: 4 }, 5.3)).toEqual({ from: 1.3, to: 1.5 });
    expect(trimFragment("end", 9, { from: 1.3, to: 4 }, 5.3)).toEqual({ from: 1.3, to: 5.3 });
  });

  it("gives unclear no card and hard word the check first", () => {
    expect(openingCards("unclear")).toEqual([]);
    expect(openingCards("can't tell")).toEqual([]);
    expect(openingCards("breath/pause").map((card) => card.kind)).toEqual(["coaching", "rephrase", "praise"]);
    expect(openingCards("searching").map((card) => card.kind)).toEqual(["coaching", "rephrase", "praise"]);
    expect(openingCards("hard word")).toEqual([{ kind: "easier", text: "none" }]);
    expect(cardsAfterEasierWord("none").map((card) => card.kind)).toEqual(["coaching", "praise"]);
    expect(cardsAfterEasierWord("simpler").map((card) => card.text)).toEqual([
      "Last year we doubled the team through simpler.",
      "Say it slower, every sound clear.",
      "You landed the word.",
    ]);
  });

  it("matches the fragment screen", () => {
    expect(fragmentStamp(1.3)).toBe("0:01.3");
    expect(fragmentStamp(4)).toBe("0:04.0");
    expect(`${fragmentStamp(1.3)}–${fragmentStamp(4)}`).toBe("0:01.3–0:04.0");
  });
});
