import type { NextAuthOptions } from "next-auth"
import CredentialsProvider from "next-auth/providers/credentials"
import GoogleProvider from "next-auth/providers/google"

export const authOptions: NextAuthOptions = {
  providers: [
    // ── Google OAuth (same settings as abs-univ.com, extended to ecampus) ──
    GoogleProvider({
      clientId: process.env.NEXT_GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.NEXT_GOOGLE_CLIENT_SECRET ?? "",
      // Restrict to abs-univ.com domain (applies to all subdomains including ecampus)
      authorization: {
        params: {
          hd: "abs-univ.com",
        },
      },
      profile(profile) {
        return {
          id: profile.sub,
          name: profile.name,
          email: profile.email,
          role: "user", // Default role; admin set in Supabase
        }
      },
    }),

    // ── Credentials (existing) ────────────────────────────────────────
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        // This is where you would typically query your database
        // to find the user and verify the password
        if (credentials?.username === "admin" && credentials?.password === "password") {
          return { id: "1", name: "Admin User", email: "admin@example.com", role: "admin" }
        } else if (credentials?.username === "student" && credentials?.password === "password") {
          return { id: "2", name: "Student User", email: "student@example.com", role: "student" }
        } else if (credentials?.username === "teacher" && credentials?.password === "password") {
          return { id: "3", name: "Teacher User", email: "teacher@example.com", role: "teacher" }
        }
        return null
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.role = token.role as string
      }
      return session
    },
  },
  pages: {
    signIn: "/login",
  },
}
