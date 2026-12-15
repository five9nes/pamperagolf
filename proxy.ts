import { NextResponse, type NextRequest } from "next/server";
import { DISCOUNT_COOKIE, SRC_COOKIE, cookieOptions } from "@/lib/cookies";
import { cleanSrc, referrals } from "@/lib/site";

/*
 * Referral links: remembers who sent the visitor (?src=jake) for the cart to carry to the
 * order, and puts a creator's audience code in waiting. Only runs on page URLs with ?src.
 */
export function proxy(request: NextRequest) {
  const response = NextResponse.next();
  const src = cleanSrc(request.nextUrl.searchParams.get("src"));
  if (!src) return response;
  response.cookies.set(SRC_COOKIE, src, cookieOptions);
  const code = referrals.creators[src];
  if (code) response.cookies.set(DISCOUNT_COOKIE, code.toUpperCase(), cookieOptions);
  return response;
}

export const config = {
  matcher: [
    {
      source: "/((?!api|_next/static|_next/image|.*\\..*).*)",
      has: [{ type: "query", key: "src" }],
    },
  ],
};
