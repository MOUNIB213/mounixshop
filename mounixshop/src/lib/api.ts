
import { NextResponse } from "next/server";
export function ok(data: unknown, status = 200) { return NextResponse.json({ ok: true, data }, { status }); }
export function fail(message: string, status = 400) { return NextResponse.json({ ok: false, error: message }, { status }); }
export function errorStatus(message: string): number {
  if (message === "unauthorized") return 401;
  if (message === "forbidden") return 403;
  if (message === "insufficient_balance") return 402;
  if (message.includes("not_found")) return 404;
  if (message.includes("unavailable")) return 409;
  return 400;
}
