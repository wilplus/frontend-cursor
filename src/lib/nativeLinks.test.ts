/*
STORY    As a speaker with the iPhone app, I want a coach's link or an invite link tapped in Messages, WhatsApp or Mail to open in the app, on that page, so that I never land in Safari signed out.
OUTCOME
  O1  The association file Apple reads names the app (team id and bundle id) and the paths that open in it: the chat with the coach's feedback, invite links and the account pages; without the team id there is no file, and every link opens in Safari as before.
  O2  A tapped willpowerlab.com link opens its own page in the app, with its query; a link to another site, or not over https, opens nothing.
PROVES   O1 -> the association file names the app and its paths, and is absent without the team id
         O2 -> a willpowerlab.com link opens its page in the app; another site's does not
*/
import { afterEach, expect, it, vi } from "vitest";
import { GET } from "@/app/.well-known/apple-app-site-association/route";
import { appPathOf } from "./nativeLinks";

afterEach(() => vi.unstubAllEnvs());

it("the association file names the app and its paths, and is absent without the team id", async () => {
  vi.stubEnv("APPLE_TEAM_ID", "");
  expect(GET().status).toBe(404);

  vi.stubEnv("APPLE_TEAM_ID", "ABCDE12345");
  const res = GET();
  expect(res.status).toBe(200);
  expect(res.headers.get("content-type")).toContain("application/json");
  const body = await res.json();
  expect(body.applinks.details).toEqual([
    {
      appIDs: ["ABCDE12345.com.willpowerlab.app"],
      components: [{ "/": "/chat" }, { "/": "/chat/*" }, { "/": "/c/*" }, { "/": "/account/*" }],
    },
  ]);
});

it("a willpowerlab.com link opens its page in the app; another site's does not", () => {
  expect(appPathOf("https://www.willpowerlab.com/chat?lens=arc-1")).toBe("/chat?lens=arc-1");
  const rehearsal = "/chat?calendar15=30f96422-4774-4a12-a183-4271db125cdb";
  expect(appPathOf(`https://www.willpowerlab.com${rehearsal}`)).toBe(rehearsal);
  expect(appPathOf("https://willpowerlab.com/c/q3V8kR2mZ")).toBe("/c/q3V8kR2mZ");
  expect(appPathOf("https://evil.example/chat")).toBeNull();
  expect(appPathOf("http://www.willpowerlab.com/chat")).toBeNull();
  expect(appPathOf("com.willpowerlab.app://auth/callback?code=x")).toBeNull();
});
