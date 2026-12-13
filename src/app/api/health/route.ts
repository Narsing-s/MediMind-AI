import { NextResponse } from "next/server";
export function GET() {
  return NextResponse.json(
    { status: "ok", service: "medimind-ai", mode: "development-foundation" },
    { headers: { "Cache-Control": "no-store" } }
  );
}
