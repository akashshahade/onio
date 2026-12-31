import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PROTECTED = ["/app", "/warehouse", "/alerts", "/devices", "/automation", "/connectivity", "/settings", "/support", "/onboarding", "/profile"];

function isProtected(pathname: string) {
  return PROTECTED.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

function withPath(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set("x-onio-path", request.nextUrl.pathname);
  return NextResponse.next({ request: { headers } });
}

function redirectTo(request: NextRequest, pathname: string, session: NextResponse) {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.search = "";
  const response = NextResponse.redirect(url);
  session.cookies.getAll().forEach((cookie) => response.cookies.set(cookie));
  return response;
}

export async function updateSession(request: NextRequest) {
  let response = withPath(request);
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = withPath(request);
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const { data } = await supabase.auth.getUser();
  const user = data.user;
  const { pathname } = request.nextUrl;
  const onboarded = user?.user_metadata?.onboarded === true;

  if (!user && pathname === "/reset-password") {
    return redirectTo(request, "/forgot-password", response);
  }

  if (!user && isProtected(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = pathname === "/app" ? "" : `?next=${encodeURIComponent(pathname)}`;
    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  }

  if (user && (pathname === "/login" || pathname === "/signup" || pathname === "/forgot-password")) {
    return redirectTo(request, onboarded ? "/app" : "/onboarding", response);
  }

  if (user && !onboarded && isProtected(pathname) && pathname !== "/onboarding") {
    return redirectTo(request, "/onboarding", response);
  }

  if (user && onboarded && pathname === "/onboarding") {
    return redirectTo(request, "/app", response);
  }

  return response;
}
