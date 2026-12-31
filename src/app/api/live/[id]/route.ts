import { NextResponse, type NextRequest } from "next/server";

import { RELAYS, type DeviceCommand } from "@/lib/protocol";
import { queueCommand } from "@/lib/server/db";
import { createClient } from "@/lib/supabase/server";

type Ctx = { params: Promise<{ id: string }> };

/** Queue a relay command for the module's next check-in. */
export async function POST(req: NextRequest, { params }: Ctx) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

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
    const relays = body.relays as Record<string, unknown>;
    cmd.relays = Object.fromEntries(
      RELAYS.filter((name) => relays[name] === true || relays[name] === false || relays[name] === "auto").map((name) => [name, relays[name] as boolean | "auto"]),
    );
  }
  if (!cmd.relays || !Object.keys(cmd.relays).length) return NextResponse.json({ error: "No relay command" }, { status: 422 });

  await queueCommand(id, cmd);
  return NextResponse.json({ ok: true, queued: cmd });
}
