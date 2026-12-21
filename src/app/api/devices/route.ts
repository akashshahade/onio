import { NextResponse, type NextRequest } from "next/server";

import { listLatest, verifyAdmin } from "@/lib/server/db";

/** Latest reading from every device that has checked in. Used by the dashboard once it switches off demo data. */
export async function GET(req: NextRequest) {
  if (!verifyAdmin(req.headers.get("x-onio-admin"))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ devices: await listLatest() });
}
