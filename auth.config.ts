import type { NextAuthConfig } from "next-auth"
import GitHub from "next-auth/providers/github"
import Google from "next-auth/providers/google"

export const authConfig = {
  // Required for self-hosted deployments (anywhere but Vercel, which sets
  // this automatically). Without it, Auth.js rejects the request's Host
  // header with an "UntrustedHost" error — see the defensive isLoggedIn
  // check in proxy.ts for why that error was silently bypassing auth
  // entirely rather than just failing a request.
  trustHost: true,
  providers: [
    GitHub({
      clientId: process.env.AUTH_GITHUB_ID,
      clientSecret: process.env.AUTH_GITHUB_SECRET,
      allowDangerousEmailAccountLinking: true,
    }),
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
      allowDangerousEmailAccountLinking: true,
    }),
  ],
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: '/login',
  },
  callbacks: {
    async signIn({ user }) {
      // Optional allowlist: set ALLOWED_EMAILS (comma-separated) in the
      // environment to restrict sign-in to specific accounts — useful since
      // this is typically a single-user personal LMS. Left unset, the app
      // keeps its previous behavior of accepting any Google/GitHub account.
      const allowList = process.env.ALLOWED_EMAILS
      if (allowList && allowList.trim().length > 0) {
        const allowed = allowList
          .split(",")
          .map((e) => e.trim().toLowerCase())
          .filter(Boolean)
        const email = user.email?.toLowerCase()
        if (!email || !allowed.includes(email)) {
          return false
        }
      }
      return true
    },
    async session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub
        if (token.name) {
          session.user.name = token.name as string
        }
      }
      return session
    },
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.sub = user.id
        if (user.name) token.name = user.name
      }
      if (trigger === "update" && session?.name) {
        token.name = session.name
      }
      return token
    }
  }
} satisfies NextAuthConfig
