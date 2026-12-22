import { NextRequest, NextResponse } from "next/server";
import { callBackend } from "@/app/api/_lib/backend";

export const runtime = "nodejs";

type Context = { params: { path?: string[] } };

/** "students", an id, a part's number: nothing that could name another route. */
const PLAIN = /^[A-Za-z0-9-]+$/;

/** The coach's own pages (backend routes/v2/practice.py): room, students,
 *  answers, prompts, the list of things to fix, and its videos. One lane,
 *  because the backend checks on every route that the caller is a coach.
 *  A video part is raw bytes; everything else is JSON. */
async function proxy(req: NextRequest, { params }: Context) {
  const segments = params.path ?? [];
  if (!segments.every((segment) => PLAIN.test(segment))) {
    return NextResponse.json({ code: "NOT_FOUND", error: "Not found." }, { status: 404 });
  }
  const path = ["/v2/coach", ...segments].join("/");
  const bytes = req.method === "GET" || req.method === "DELETE" ? null : await req.arrayBuffer();
  const response = await callBackend(path, {
    method: req.method,
    ...(bytes ? { body: bytes, headers: { "Content-Type": req.headers.get("Content-Type") || "application/json" } } : {}),
  });
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const DELETE = proxy;
