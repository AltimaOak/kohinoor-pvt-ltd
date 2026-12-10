import { NextRequest, NextResponse } from "next/server";
import { isAdminHostname } from "@/lib/admin-host";

export function proxy(request: NextRequest) {
  if (!isAdminHostname(request.headers.get("host"))) {
    return new NextResponse(null, { status: 404 });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};