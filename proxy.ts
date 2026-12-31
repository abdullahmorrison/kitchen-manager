import { NextResponse, type NextRequest } from "next/server";
import { door, leadsTo } from "./lib/doors";

/** Everything passes here first, so a door can't lead anywhere it shouldn't. */
export function proxy(request: NextRequest) {
  return leadsTo(door(), request.nextUrl.pathname, request.method) ? NextResponse.next() : new NextResponse("Not found", { status: 404 });
}
