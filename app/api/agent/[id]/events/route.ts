import { backendUrl } from "@/lib/server/backend-url";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
const backend = backendUrl();

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const headers = new Headers({ Accept: "text/event-stream" });
  for (const name of ["user-agent", "x-forwarded-for"]) {
    const value = req.headers.get(name);
    if (value !== null) headers.set(name, value);
  }
  try {
    const incoming = new URL(req.url);
    const target = new URL(`/api/v1/sessions/${encodeURIComponent(id)}/events${incoming.search}`, backend);
    const response = await fetch(target, { cache: "no-store", signal: req.signal, headers });
    return new Response(response.body, { status: response.status, headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no" } });
  } catch (error) {
    if (req.signal.aborted) return new Response(null, { status: 204 });
    return NextResponse.json({ error: error instanceof Error ? error.message : String(error) }, { status: 502 });
  }
}
