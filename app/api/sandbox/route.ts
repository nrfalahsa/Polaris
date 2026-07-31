import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    // This route has no session/auth check by design — it's meant to be
    // called only from our own MateriRenderer, always loaded into an
    // iframe with sandbox="allow-scripts" (never "allow-same-origin"), so
    // the response below never runs with access to this app's cookies from
    // *our* own pages. But without any check here, nothing stops another
    // site from auto-submitting a hidden form here with target="_blank",
    // which would load the response as a real top-level, cookie-bearing
    // document on this origin.
    //
    // We check same-origin-ness via three signals, in order of preference,
    // and fail closed if none of them can positively confirm it — rather
    // than trusting an unverifiable request just because one particular
    // header happened to be missing:
    //   1. `Sec-Fetch-Site`, sent by all current major browsers.
    //   2. `Origin`, which browsers attach to POST requests (including
    //      same-origin ones) even when Sec-Fetch-Site isn't supported.
    //   3. `Referer`, as a last resort for older clients that send neither.
    const sameOrigin = req.nextUrl.origin;
    const fetchSite = req.headers.get("sec-fetch-site");
    const origin = req.headers.get("origin");
    const referer = req.headers.get("referer");

    let isSameOrigin: boolean;
    if (fetchSite) {
      isSameOrigin = fetchSite === "same-origin";
    } else if (origin) {
      isSameOrigin = origin === sameOrigin;
    } else if (referer) {
      try {
        isSameOrigin = new URL(referer).origin === sameOrigin;
      } catch {
        isSameOrigin = false;
      }
    } else {
      // No signal at all to verify same-origin-ness — fail closed.
      isSameOrigin = false;
    }

    if (!isSameOrigin) {
      return new NextResponse("Forbidden", { status: 403 });
    }

    const formData = await req.formData();
    const html = formData.get("html") as string;

    if (!html) {
      return new NextResponse("No HTML provided", { status: 400 });
    }

    // Relaxed CSP so student-authored interactive demos (arbitrary inline
    // scripts, eval, external CDN assets) can run — scoped down from the
    // previous literal `default-src *` mainly to drop the bare wildcard.
    // NOTE: `https:` as a source scheme still matches this app's own https
    // origin too — CSP has no "allow any host except this one" primitive —
    // so this header alone can't stop the sandboxed content from reaching
    // Polaris's own API. The actual protection against that is the
    // sandbox="allow-scripts" (no allow-same-origin) attribute the parent
    // page puts on the iframe: that gives this document an opaque, unique
    // origin at the browser level, so same-origin fetches/cookies simply
    // don't apply to it regardless of what this CSP header says. The
    // same-origin check above is what defends the case this header can't:
    // someone loading this route as a real top-level navigation.
    return new NextResponse(html, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy":
          "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' https: data: blob:; style-src 'unsafe-inline' https: data:; img-src https: data: blob:; font-src https: data:; media-src https: data: blob:; connect-src https: data: blob:; frame-src https: data: blob:; frame-ancestors 'self';",
      },
    });
  } catch {
    return new NextResponse("Error parsing form data", { status: 400 });
  }
}
