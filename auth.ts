import { cookies } from "next/headers"
import NextAuth from "next-auth"
import { DrizzleAdapter } from "@auth/drizzle-adapter"
import { db } from "./lib/db"
import * as schema from "./lib/db/schema"
import { authConfig } from "./auth.config"
import { seedUser } from "./lib/db/seed"
import { routing } from "./i18n/routing"

export const { handlers, signIn, signOut, auth } = NextAuth({
  ...authConfig,
  adapter: DrizzleAdapter(db, {
    usersTable: schema.users,
    accountsTable: schema.accounts,
    sessionsTable: schema.sessions,
    verificationTokensTable: schema.verificationTokens,
  }),
  events: {
    async createUser({ user }) {
      if (user.id) {
        // Fall back to the app's actual default locale (routing.ts) rather
        // than a hardcoded string, so this can't silently drift out of sync
        // with i18n/routing.ts again.
        let locale: string = routing.defaultLocale;
        try {
          const cookieStore = await cookies();
          locale = cookieStore.get("NEXT_LOCALE")?.value || routing.defaultLocale;
        } catch {
          // Ignore error if cookies cannot be read in this context
        }
        await seedUser(user.id, locale)
      }
    }
  }
})
