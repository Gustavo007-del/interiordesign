import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { parseEnquiry } from "@/lib/enquiries";

export async function POST(request: Request) {
  if (Number(request.headers.get("content-length")) > 20000) return new Response(null, { status: 413 });
  const data = await request.formData().catch(() => null);
  const record = parseEnquiry(data);
  if (!record) return new Response(null, { status: 400 });
  const dir = join(process.cwd(), ".enquiries");
  try {
    await mkdir(dir, { recursive: true, mode: 0o700 });
    await writeFile(
      join(dir, crypto.randomUUID() + ".json"),
      JSON.stringify({ ...record, createdAt: new Date() }),
      { flag: "wx", mode: 0o600 },
    );
    return new Response(null, { status: 201 });
  } catch {
    return new Response(null, { status: 503 });
  }
}
