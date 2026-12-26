import { NextRequest, NextResponse } from "next/server";

const PROTECTED_ROUTES = [
  "/",
  "/experiences",
  "/links",
  "/categories",
  "/projects",
  "/subdomains",
  "/api-builder",
  "/profile",
];

export function proxy(req: NextRequest) {
  const token = req.cookies.get("token")?.value;
  const pathname = req.nextUrl.pathname;

  const isProtected = PROTECTED_ROUTES.some(
    (route) => pathname === route || (route !== "/" && pathname.startsWith(`${route}/`))
  );

  // Rute terproteksi tanpa token -> redirect ke /login
  if (isProtected && !token) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  // Sudah login & akses /login -> redirect ke /
  if (token && pathname === "/login") {
    return NextResponse.redirect(new URL("/", req.url));
  }

  // Rute 1-segmen non-protected (mis. /:shortUrl) diteruskan tanpa auth
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/experiences/:path*",
    "/links/:path*",
    "/categories/:path*",
    "/projects/:path*",
    "/subdomains/:path*",
    "/api-builder/:path*",
    "/profile/:path*",
    "/login",
    "/:path",
  ],
};
