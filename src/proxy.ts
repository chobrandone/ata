import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic route protection. Signed-out visitors are redirected to /login before
 * any member or staff route renders. Full authorisation (role, account state,
 * subscription gate) is enforced again on the server in each layout, action and
 * route handler, and by RLS in Supabase.
 */
const PROTECTED = ["/dashboard", "/messages", "/onboarding", "/admin", "/settings", "/notifications"];

export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (PROTECTED.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    if (!req.cookies.get("ata_session")?.value) {
      const url = req.nextUrl.clone();
      url.pathname = "/login";
      url.search = `?next=${encodeURIComponent(pathname + search)}`;
      return NextResponse.redirect(url);
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/messages/:path*", "/onboarding/:path*", "/admin/:path*", "/settings/:path*", "/notifications/:path*"],
};
