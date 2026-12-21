import { NextResponse, type NextRequest } from "next/server";

import { RELAYS, type DeviceCommand } from "@/lib/protocol";
import { getHistory, queueCommand, verifyAdmin } from "@/lib/server/db";

type Ctx = { params: Promise<{ id: string }> };

/** History for one device. ?hours=24 */
export async function GET(req: NextRequest, { params }: Ctx) {
  if (!verifyAdmin(req.headers.get("x-onio-admin"))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const hours = Math.min(168, Math.max(1, Number(req.nextUrl.searchParams.get("hours")) || 24));
  return NextResponse.json({ id, readings: await getHistory(id, Date.now() - hours * 3600e3) });
}

/**
 * Queue a command for the device's next check-in.
 * Body: { relays?: { fan: true | false | "auto", ... }, intervalSec?: number }
 */
export async function POST(req: NextRequest, { params }: Ctx) {
  if (!verifyAdmin(req.headers.get("x-onio-admin"))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  if (!/^[A-Z]{3}-\d{4}$/.test(id)) return NextResponse.json({ error: "Unknown device" }, { status: 404 });

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const cmd: DeviceCommand = {};
  if (body.relays && typeof body.relays === "object") {
    const r = body.relays as Record<string, unknown>;
    cmd.relays = Object.fromEntries(
      RELAYS.filter((k) => r[k] === true || r[k] === false || r[k] === "auto").map((k) => [k, r[k] as boolean | "auto"]),
    );
  }
  if (typeof body.intervalSec === "number" && body.intervalSec >= 5 && body.intervalSec <= 3600) cmd.intervalSec = Math.round(body.intervalSec);

  await queueCommand(id, cmd);
  return NextResponse.json({ ok: true, queued: cmd });
}
