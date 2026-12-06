import { writeFile } from "node:fs/promises";
import { join } from "node:path";

export async function POST(request: Request) {
  const phase = await request.text();
  if (!["launch", "swipe"].includes(phase) || !process.env.RUNNER_TEMP) return new Response(null, { status: 400 });
  await writeFile(join(process.env.RUNNER_TEMP, "capture-" + phase), "ready");
  return new Response(null, { status: 204 });
}
