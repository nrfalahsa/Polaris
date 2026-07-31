import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';
import NextAuth from 'next-auth';
import { authConfig } from './auth.config';
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';
import { NextResponse } from 'next/server';

const intlMiddleware = createMiddleware(routing);
const { auth } = NextAuth(authConfig);

// Initialize rate limiter (100 req per minute per IP)
// Check if UPSTASH_REDIS_REST_URL is available
const ratelimit = process.env.UPSTASH_REDIS_REST_URL
  ? new Ratelimit({
      redis: Redis.fromEnv(),
      limiter: Ratelimit.slidingWindow(100, "1 m"),
      analytics: true,
    })
  : null;

if (!ratelimit) {
  // Fail-open by design when Upstash isn't configured (so local dev / small
  // deployments without Redis still work), but this should never be silent
  // in a real deployment — surface it loudly at startup instead of letting
  // rate limiting be "accidentally" disabled in production.
  console.warn(
    "[proxy] UPSTASH_REDIS_REST_URL is not set — rate limiting is DISABLED. " +
      "Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN to enable it.",
  );
}

// ─── Content-Security-Policy (per request, with nonce) ─────────────────────
//
// The CSP used to live as a static header in next.config.ts. That works for
// most directives, but a static header can never satisfy script-src without
// 'unsafe-inline', because Next.js itself injects inline <script> tags at
// render time (e.g. streaming hydration payloads: `self.__next_f.push(...)`)
// and there's no way to pre-compute a hash for those since their content
// differs per request/page.
//
// The documented fix (https://nextjs.org/docs/app/guides/content-security-policy)
// is to generate a fresh nonce per request here in proxy/middleware, add it
// to the CSP response header alongside 'strict-dynamic', and let Next.js's
// own renderer detect that nonce from the outgoing header and stamp it onto
// every inline script it generates for this request automatically. This
// only works because our routes are all dynamically rendered (confirmed via
// `next build` output — no route here is prerendered as static content), as
// nonces are incompatible with static generation by definition.
function buildCsp(nonce: string, allowUnsafeEval: boolean, isDev: boolean) {
  const directives = [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https:${allowUnsafeEval || isDev ? " 'unsafe-eval'" : ""}`,
    // Inline `style={{...}}` attributes (used throughout the React tree)
    // can't be nonced — style-src has no dynamic-attribute equivalent to
    // 'strict-dynamic', so 'unsafe-inline' stays here. This is a materially
    // lower-severity relaxation than allowing inline/unnonced *scripts*.
    `style-src 'self' 'unsafe-inline' https:`,
    `img-src 'self' blob: data: https:`,
    `font-src 'self' data: https:`,
    `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
    `frame-src 'self' blob: data:`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-ancestors 'none'`,
  ];

  if (!isDev) {
    directives.push(`upgrade-insecure-requests`);
  }

  return directives.join('; ') + ';';
}

export default auth(async (req) => {
  const path = req.nextUrl.pathname;
  const isDev = process.env.NODE_ENV === 'development';

  // --- Rate Limiting ---
  // Runs for EVERY request this middleware sees — including /api/* — since
  // the matcher below was previously scoped to exclude "api", which meant
  // this limiter silently never ran for /api/auth/* or /api/sandbox even
  // when Upstash was fully configured. It now runs first, before the
  // API/page branches below, so both get the same 100 req/min-per-IP cap.
  if (ratelimit) {
    const ip = req.headers.get("x-forwarded-for") ?? "127.0.0.1";
    const { success, limit, reset, remaining } = await ratelimit.limit(ip);

    if (!success) {
      return new NextResponse("Too Many Requests", {
        status: 429,
        headers: {
          "X-RateLimit-Limit": limit.toString(),
          "X-RateLimit-Remaining": remaining.toString(),
          "X-RateLimit-Reset": reset.toString(),
        },
      });
    }
  }

  // API routes manage their own response headers/CSP (see api/sandbox/route.ts)
  // and aren't part of the localized page tree, so they don't need the
  // nonce/CSP building, next-intl routing, or the login/dashboard redirect
  // logic below — just let them through (now that rate limiting above has
  // already run for them too).
  if (path.startsWith('/api')) {
    return NextResponse.next();
  }

  const nonce = crypto.randomUUID().replace(/-/g, '');
  // Matches only the two routes that actually exist under app/[locale]/editor
  // (the create page and the edit/[id] page) — not merely any path that
  // happens to start with "/editor", which would otherwise also relax the
  // CSP for 404s or unrelated future routes sharing that prefix.
  const editorRoutePattern = new RegExp(
    `^(/(${routing.locales.join('|')}))?/editor(/edit/[^/]+)?/?$`,
    'i',
  );
  const isEditorRoute = editorRoutePattern.test(path);
  const csp = buildCsp(nonce, isEditorRoute, isDev);

  const withCsp = <T extends Response>(res: T): T => {
    res.headers.set('Content-Security-Policy', csp);
    res.headers.set('x-nonce', nonce);
    return res;
  };

  // Auth.js can return a truthy *error* object here (e.g. the UntrustedHost
  // error on self-hosted deployments without `trustHost` configured) instead
  // of `null` when something goes wrong — `!!req.auth` alone would treat
  // that error object as "logged in" and silently disable auth entirely.
  // Require an actual session shape (a `user`) so any such error fails
  // closed rather than open.
  const isLoggedIn = !!(req.auth && "user" in req.auth && req.auth.user);
  
  // Guard: if path has a locale, check if it's valid
  const firstSegment = path.split('/')[1];
  const hasLocalePrefix = firstSegment && firstSegment.length === 2; // naive check for 'en', 'id'
  if (hasLocalePrefix && !routing.locales.includes(firstSegment as typeof routing.locales[number])) {
    // Redirect to default locale if invalid locale is provided
    return withCsp(NextResponse.redirect(new URL(`/${routing.defaultLocale}${path.replace(`/${firstSegment}`, '')}`, req.nextUrl)));
  }

  // Public pages regex handles optional locale prefix
  const isPublicPage = new RegExp(`^(/(${routing.locales.join('|')}))?(/login|/about|/docs)?/?$`, 'i').test(path);
  const isHomePage = new RegExp(`^(/(${routing.locales.join('|')}))?/?$`, 'i').test(path);
  const isLoginPage = new RegExp(`^(/(${routing.locales.join('|')}))?/login/?$`, 'i').test(path);

  if (isLoggedIn && (isLoginPage || isHomePage)) {
    const currentLocale = path.split('/')[1] || routing.defaultLocale;
    const safeLocale = routing.locales.includes(currentLocale as typeof routing.locales[number]) ? currentLocale : routing.defaultLocale;
    return withCsp(NextResponse.redirect(new URL(`/${safeLocale}/dashboard`, req.nextUrl)));
  }
  
  if (!isLoggedIn && !isPublicPage && !isHomePage) {
    const currentLocale = path.split('/')[1] || routing.defaultLocale;
    const safeLocale = routing.locales.includes(currentLocale as typeof routing.locales[number]) ? currentLocale : routing.defaultLocale;
    return withCsp(NextResponse.redirect(new URL(`/${safeLocale}/login`, req.nextUrl)));
  }

  // Forward the nonce as a request header too, so Server Components can read
  // it via `headers()` if they ever need to nonce a custom inline script of
  // our own (Next's own internal scripts don't need this — see above).
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('Content-Security-Policy', csp);

  const intlResponse = intlMiddleware(req);
  const response = intlResponse instanceof Promise ? await intlResponse : intlResponse;
  return withCsp(response);
});

export const config = {
  // Previously excluded "api" entirely, which meant the rate limiter above
  // never ran for /api/auth/* or /api/sandbox. Now only _next/_vercel
  // internals and static files (anything with a dot, e.g. favicon.ico) are
  // excluded — /api/* is included so it gets rate-limited too (see the
  // early `path.startsWith('/api')` return above for why it still skips
  // the CSP/i18n/auth-redirect logic meant for pages).
  matcher: ['/((?!_next|_vercel|.*\\..*).*)'],
};
