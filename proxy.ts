// proxy.ts (Next.js 16's name for middleware): runs before every page request.
// It only checks whether a session cookie exists, which is fast and needs no database.
// The real check happens in every API route (requireUser), so a fake cookie gets you an
// empty page shell at most, never anyone's data.
import { NextResponse, type NextRequest } from "next/server";

const PUBLIC_PAGES = ["/login", "/signup"];

export function proxy(request: NextRequest) {
  const hasSession = request.cookies.has("session");
  const isPublic = PUBLIC_PAGES.includes(request.nextUrl.pathname);

  if (!hasSession && !isPublic) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (hasSession && isPublic) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Pages only: skip API routes (they return 401 themselves), Next's files and public assets.
  matcher: ["/((?!api|_next/static|_next/image|images|favicon.ico).*)"],
};
