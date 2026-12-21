import { NextResponse, type NextRequest } from "next/server";

import { parseTelemetry, type IngestResponse } from "@/lib/protocol";
import { saveReading, takeCommand, verifyDevice } from "@/lib/server/db";

/**
 * ESP32 check-in. Called every 30–60 s.
 * Headers: Authorization: Bearer <device key>
 * Body: TelemetryPayload (JSON)
 * Response: pending command for this device, if any.
 */
export async function POST(req: NextRequest) {
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > 4096) return NextResponse.json({ error: "Payload too large" }, { status: 413 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const data = parseTelemetry(body);
  if (!data) return NextResponse.json({ error: "Invalid payload" }, { status: 422 });

  const key = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? null;
  if (!verifyDevice(data.id, key)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await saveReading(data);
  const res: IngestResponse = { ok: true, serverTime: Date.now(), command: await takeCommand(data.id) };
  return NextResponse.json(res);
}
