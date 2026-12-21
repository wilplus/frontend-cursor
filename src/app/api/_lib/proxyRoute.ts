import "server-only";
import { NextRequest, NextResponse } from "next/server";
import { callBackend, type Failures, type Relay } from "@/app/api/_lib/backend";

/* -------------------------------------------------------------------------- */
/*  proxyRoute — a route handler that only relays (frontend glue cut,         */
/*  2026-10-12). Most BFF routes were the same eight to twenty lines around   */
/*  one callBackend call, differing in the path and a few options. A route    */
/*  that only relays is now one line:                                         */
/*                                                                            */
/*    export const POST = proxyRoute("POST", "/v2/x/:id/y", { body: "json" }); */
/*                                                                            */
/*  `:name` in the path is the route's own `[name]` param, URI-encoded. It    */
/*  calls callBackend exactly as the hand-written routes did, so auth, the     */
/*  request id and the envelopes are callBackend's.                           */
/* -------------------------------------------------------------------------- */

export interface ProxyOptions {
  query?: readonly string[];
  /** The request body, sent as JSON: "text" exactly as it came, "json" as it
   *  came or `{}` when empty. Omit to send none. */
  body?: "text" | "json";
  relay?: Relay;
  failures?: Failures;
  /** Forward the guest owner token when there is no session (Phase 0.6). */
  guest?: boolean;
  /** Answer with `Cache-Control: no-store`. */
  noStore?: boolean;
  /** Forward the request's `Range` header: a recording played back, which
   *  Safari asks for in byte ranges (with `relayAudio`). */
  range?: boolean;
  /** Your chat on any website (backend N567): forward the widget visitor's
   *  secret header. "public" also needs no sign-in (the visitor has no
   *  account); "signed-in" keeps sign-in required ("Keep this chat"). */
  widgetGuest?: "public" | "signed-in";
}

export const WIDGET_GUEST_HEADER = "X-Willab-Widget-Guest";

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
type Context = { params: Record<string, string> };

/** `/v2/x/:id/y` with each `:param` from the route's params, URI-encoded. */
function fill(template: string, params: Record<string, string>): string {
  return template.replace(/:(\w+)/g, (_, name: string) => encodeURIComponent(params[name]));
}

export function proxyRoute(method: Method, template: string, options: ProxyOptions = {}) {
  return async function handler(req: NextRequest, context: Context): Promise<NextResponse> {
    const text = options.body ? await req.text() : null;
    const path = fill(template, context?.params ?? {});
    const query = proxyQuery(req, options.query);
    const response = await callBackend(query ? path + "?" + query : path, proxyInit(method, req, options, text));
    if (options.noStore) response.headers.set("Cache-Control", "no-store");
    return response;
  };
}

function proxyQuery(req: NextRequest, names: readonly string[] | undefined): string {
  const query = new URLSearchParams();
  for (const name of names ?? []) {
    const value = req.nextUrl.searchParams.get(name);
    if (value) query.set(name, value);
  }
  return query.size ? query.toString() : "";
}

function proxyInit(method: Method, req: NextRequest, options: ProxyOptions, text: string | null) {
  const headers = proxyHeaders(req, options, text);
  return {
    method,
    ...(Object.keys(headers).length ? { headers } : {}),
    ...(text === null ? {} : { body: options.body === "json" ? text || "{}" : text }),
    ...(options.widgetGuest === "public" ? { requireAuth: false } : {}),
    ...(options.relay ? { relay: options.relay } : {}),
    ...(options.failures ? { failures: options.failures } : {}),
    ...(options.guest ? { guestOwnerFrom: req } : {}),
  };
}

function proxyHeaders(req: NextRequest, options: ProxyOptions, text: string | null): Record<string, string> {
  const range = options.range ? req.headers.get("Range") : null;
  const visitor = options.widgetGuest ? req.headers.get(WIDGET_GUEST_HEADER) : null;
  return {
    ...(range ? { Range: range } : {}),
    ...(text === null ? {} : { "Content-Type": "application/json" }),
    ...(visitor ? { [WIDGET_GUEST_HEADER]: visitor } : {}),
  };
}
