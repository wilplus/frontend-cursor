import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { callBackend } from "@/app/api/_lib/backend";
import { clientHeaders } from "@/app/api/_lib/accountRoute";

const DATA_CONSENT = "/account/data-consent";

/** A Supabase client on this request's cookies, writing any it sets onto
 *  `response` (the getAll/setAll API; see the recovery branch below). */
function cookieClient(req: NextRequest, response: NextResponse) {
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return req.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set({ name, value, ...options });
          });
        },
      },
    }
  );
}

/** Email and password on Data & consent (backend N190): the link that
 *  changes the email. The one-time token is the proof, so it works on any
 *  device; the backend changes the email and logs it. Back to the card,
 *  through sign-in when this browser has no session. */
async function confirmEmailChange(req: NextRequest, token: string): Promise<NextResponse> {
  let outcome = "failed";
  try {
    const response = await callBackend("/v2/account/email/confirm", {
      method: "POST",
      requireAuth: false,
      token: null,
      headers: { ...clientHeaders(req), "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    });
    if (response.ok) outcome = "changed";
  } catch (err) {
    console.error("[Auth Callback] Email change not confirmed:", err);
  }
  const card = `${DATA_CONSENT}?email=${outcome}`;
  // Reading the session can refresh it; the fresh cookies ride on the
  // redirect that is returned, never on one that is thrown away.
  const toCard = NextResponse.redirect(new URL(card, req.url));
  const { data } = await cookieClient(req, toCard).auth.getSession();
  if (data.session) return toCard;
  const login = new URL("/login", req.url);
  login.searchParams.set("redirectTo", card);
  return NextResponse.redirect(login);
}

/** The card's Forgot password? and Set a password links carry Supabase's
 *  token hash: verified here, so the session is in the cookies before Set
 *  new password opens. */
async function verifyRecoveryLink(req: NextRequest, tokenHash: string): Promise<NextResponse> {
  const response = NextResponse.redirect(new URL("/update-password", req.url));
  const { error } = await cookieClient(req, response).auth.verifyOtp({
    type: "recovery",
    token_hash: tokenHash,
  });
  if (error) {
    console.error("[Auth Callback] Recovery link not verified:", error);
    return NextResponse.redirect(new URL("/reset-password?error=expired", req.url));
  }
  return response;
}

function recoveryErrorParam(message: string | undefined) {
  const isPkceError = Boolean(message?.includes("PKCE") || message?.includes("code verifier"));
  return isPkceError ? "error=pkce" : "error=expired";
}

async function exchangeRecoveryCode(req: NextRequest, code: string) {
  const response = NextResponse.redirect(new URL("/update-password", req.url));
  const { error } = await cookieClient(req, response).auth.exchangeCodeForSession(code);
  if (error) {
    console.error("[Auth Callback] Error exchanging code:", error);
    return NextResponse.redirect(new URL(`/reset-password?${recoveryErrorParam(error.message)}`, req.url));
  }
  console.log("[Auth Callback] Successfully exchanged code for session");
  return response;
}

function recoveryHashPage(req: NextRequest) {
  // Hash fragments never reach the server. The inline scripts carry the
  // request's CSP nonce, and a forged nonce is stripped to a safe charset.
  const nonce = (req.headers.get("x-nonce") || "").replace(/[^A-Za-z0-9+/=_-]/g, "");
  const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Redirecting to Password Reset...</title>
          <script nonce="${nonce}">
            (function() {
              try {
                const hash = window.location.hash;
                console.log('[Auth Callback] Hash detected:', hash ? 'yes' : 'no', hash);
                if (hash && hash.length > 1) {
                  console.log('[Auth Callback] Redirecting to /update-password with hash');
                  window.location.replace('/update-password' + hash);
                } else {
                  console.warn('[Auth Callback] No hash found, redirecting without it');
                  window.location.replace('/update-password');
                }
              } catch (e) {
                console.error('[Auth Callback] Error in redirect:', e);
                window.location.replace('/update-password');
              }
            })();
          </script>
        </head>
        <body>
          <div style="text-align: center; padding: 2rem; font-family: system-ui;">
            <p>Redirecting to password reset page...</p>
            <p style="font-size: 0.875rem; color: #666;">If you're not redirected, <a href="/update-password">click here</a>.</p>
          </div>
          <script nonce="${nonce}">
            setTimeout(function() {
              const hash = window.location.hash || '';
              if (window.location.pathname !== '/update-password') {
                window.location.href = '/update-password' + hash;
              }
            }, 500);
          </script>
        </body>
      </html>
    `;
  return new NextResponse(html, {
    headers: {
      "Content-Type": "text/html",
      "Cache-Control": "no-cache, no-store, must-revalidate",
    },
  });
}

function oauthForward(req: NextRequest, requestUrl: URL, code: string, next: string | null) {
  const target = new URL("/auth/oauth-complete", req.url);
  target.searchParams.set("code", code);
  const state = requestUrl.searchParams.get("state");
  if (state) target.searchParams.set("state", state);
  if (next) target.searchParams.set("next", next);
  return NextResponse.redirect(target);
}

function oauthFailure(req: NextRequest, requestUrl: URL, oauthError: string) {
  const detail = requestUrl.searchParams.get("error_description") || oauthError;
  const errorUrl = new URL("/login", req.url);
  errorUrl.searchParams.set("error", "oauth_failed");
  errorUrl.searchParams.set("detail", detail.slice(0, 200));
  const errorCode = requestUrl.searchParams.get("error_code");
  if (errorCode) errorUrl.searchParams.set("error_code", errorCode.slice(0, 64));
  console.error("[Auth Callback] OAuth provider error:", oauthError, detail);
  return NextResponse.redirect(errorUrl);
}

function linkCallback(req: NextRequest, requestUrl: URL) {
  const type = requestUrl.searchParams.get("type");
  const emailToken = requestUrl.searchParams.get("token");
  if (type === "email_change" && emailToken) return confirmEmailChange(req, emailToken);
  const tokenHash = requestUrl.searchParams.get("token_hash");
  if (type === "recovery" && tokenHash) return verifyRecoveryLink(req, tokenHash);
  return null;
}

function recoveryCallback(req: NextRequest, requestUrl: URL) {
  const type = requestUrl.searchParams.get("type");
  const next = requestUrl.searchParams.get("next");
  const code = requestUrl.searchParams.get("code");
  if (type !== "recovery" && next !== "/update-password") return null;
  if (code) return exchangeRecoveryCode(req, code);
  return recoveryHashPage(req);
}

export async function GET(req: NextRequest) {
  const requestUrl = new URL(req.url);
  const linked = linkCallback(req, requestUrl);
  if (linked) return linked;
  const recovery = recoveryCallback(req, requestUrl);
  if (recovery) return recovery;

  const code = requestUrl.searchParams.get("code");
  const next = requestUrl.searchParams.get("next");
  if (code) return oauthForward(req, requestUrl, code, next);

  const oauthError = requestUrl.searchParams.get("error");
  if (oauthError) return oauthFailure(req, requestUrl, oauthError);
  return NextResponse.redirect(new URL(next || "/chat", req.url));
}
