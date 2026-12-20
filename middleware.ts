import {
  createServerClient,
  type CookieOptions,
} from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const pathname = request.nextUrl.pathname;

  const isDashboard =
    pathname === "/dashboard" || pathname.startsWith("/dashboard/");
  const isLogin = pathname === "/login";
  const isPlanOnboarding = pathname.startsWith("/onboarding/plan");

  if (!url || !key) {
    if (isDashboard || isPlanOnboarding) {
      return new NextResponse("Authentication is unavailable.", {
        status: 503,
      });
    }
    return response;
  }

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(
        cookiesToSet: {
          name: string;
          value: string;
          options?: CookieOptions;
        }[]
      ) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  function redirectTo(path: string) {
    const destination = request.nextUrl.clone();
    destination.pathname = path;
    destination.search = "";
    const redirectResponse = NextResponse.redirect(destination);
    response.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie);
    });
    return redirectResponse;
  }

  if ((isDashboard || isPlanOnboarding) && (error || !user)) {
    return redirectTo("/login");
  }

  if (isLogin && (error || !user)) {
    return response;
  }

  if (user && !error && (isDashboard || isPlanOnboarding || isLogin)) {
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("account_plan")
      .eq("id", user.id)
      .maybeSingle();

    const hasPlan = !profileError && Boolean(profile?.account_plan);

    if (!hasPlan && !isPlanOnboarding) {
      return redirectTo("/onboarding/plan");
    }

    if (hasPlan && (isPlanOnboarding || isLogin)) {
      return redirectTo("/dashboard");
    }
  }

  return response;
}

export const config = {
  matcher: ["/dashboard/:path*", "/login", "/onboarding/plan"],
};
