import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { prisma } from "@/lib/prisma";
import { normalizePhone } from "@/lib/utils";
import bcrypt from "bcryptjs";

const SUPER_ADMIN_EMAIL = "changeyurstyle@gmail.com";

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET,
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        identifier: { label: "Mobile Number / Email", type: "text" },
        email: { label: "Email", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const rawInput = ((credentials?.identifier ?? credentials?.email ?? "") as string).trim();
        const password = credentials?.password as string | undefined;
        if (!rawInput || !password) return null;

        let user = null;

        if (rawInput.includes("@")) {
          // Email login: preserved unchanged for Super Admin & Admins
          const candidate = await prisma.user.findUnique({
            where: { email: rawInput.toLowerCase() },
          });
          if (candidate && candidate.role === "ADMIN" && !candidate.deletedAt) {
            user = candidate;
          }
        } else {
          // Mobile number login (primary login for Agents, also works if an Admin has a phone set)
          const normalized = normalizePhone(rawInput);
          if (!normalized) return null;
          user = await prisma.user.findFirst({
            where: {
              deletedAt: null,
              OR: [{ phone: normalized }, { phone: rawInput }],
            },
          });
        }

        if (!user) return null;
        // Only the super admin email is exempt from isActive check
        if (!user.isActive && user.email !== SUPER_ADMIN_EMAIL) return null;

        const isValid = await bcrypt.compare(password, user.password);
        if (!isValid) return null;

        // Update last login (non-blocking)
        prisma.user.update({
          where: { id: user.id },
          data: { lastLogin: new Date() },
        }).catch((e) => console.error("Failed to update lastLogin:", e));

        return {
          id: user.id,
          email: user.email,
          phone: user.phone,
          name: user.name,
          role: user.role,
          isActive: user.isActive,
          isSuperAdmin: user.isSuperAdmin,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        const u = user as { role?: string; isActive?: boolean; isSuperAdmin?: boolean; phone?: string | null };
        token.id = user.id;
        token.role = u.role;
        token.isActive = u.isActive;
        token.isSuperAdmin = u.isSuperAdmin;
        token.phone = u.phone ?? null;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        const s = session.user as { role?: string; isActive?: boolean; isSuperAdmin?: boolean; phone?: string | null };
        session.user.id = token.id as string;
        s.role = token.role as string;
        s.isActive = token.isActive as boolean;
        s.isSuperAdmin = token.isSuperAdmin as boolean;
        s.phone = (token.phone as string | null) ?? null;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  session: {
    strategy: "jwt",
    maxAge: 7 * 24 * 60 * 60, // 7 days
  },
  cookies: {
    sessionToken: {
      name: `next-auth.session-token`,
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
      },
    },
  },
});
