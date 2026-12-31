import { NextResponse } from "next/server";

import { listLatest } from "@/lib/server/db";
import { createClient } from "@/lib/supabase/server";

/** Latest check-in from every module. Signed-in warehouse users only. */
export async function GET() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ devices: await listLatest() });
}
