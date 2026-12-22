import { NextRequest } from "next/server";
import { callBackend } from "@/app/api/_lib/backend";

export const runtime = "nodejs";

/** A student's recording (multipart: audio, prompt_id). Read whole here:
 *  streaming the browser's body through this hop dropped the audio. */
export async function POST(req: NextRequest) {
  const body = await req.formData();
  return callBackend("/v2/practice/takes", { method: "POST", body });
}
