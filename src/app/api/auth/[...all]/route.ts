import { NextResponse } from "next/server";

// Authentication endpoints are intentionally disabled in local-only demo mode.
function disabled() {
  return NextResponse.json({ error: "Server authentication is disabled in local demo mode." }, { status: 404 });
}
export const GET = disabled;
export const POST = disabled;
