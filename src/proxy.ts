import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { parseAllowedOrigins } from "@/lib/embed/protocol";

/**
 * - Optimistic redirect for /admin (pages and actions re-check the session server-side).
 * - Framing policy: /embed may be framed by EMBED_ALLOWED_ORIGINS, everything else only by itself.
 */
export const proxy = auth((request) => {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/admin") && pathname !== "/admin/login" && !request.auth?.user) {
    const login = new URL("/admin/login", request.url);
    login.searchParams.set("callbackUrl", pathname + request.nextUrl.search);
    return NextResponse.redirect(login);
  }

  const response = NextResponse.next();
  if (pathname.startsWith("/embed/")) {
    const origins = parseAllowedOrigins(process.env.EMBED_ALLOWED_ORIGINS);
    response.headers.set("Content-Security-Policy", `frame-ancestors ${origins.includes("*") ? "*" : ["'self'", ...origins].join(" ")}`);
  } else {
    response.headers.set("Content-Security-Policy", "frame-ancestors 'self'");
    response.headers.set("X-Frame-Options", "SAMEORIGIN");
  }
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("X-Content-Type-Options", "nosniff");
  return response;
});

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|models|hdri|textures|draco|embed\\.js|favicon\\.ico).*)"],
};
