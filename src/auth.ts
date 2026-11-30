import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
import { z } from "zod";

const schema = z.object({
  email: z.email(),
  password: z.string().min(1),
  rememberMe: z.enum(["true", "false"]).optional(),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  pages: {
    signIn: "/admin/login",
  },

  session: {
    strategy: "jwt",
    // BIOLANE_REMEMBER_ME_V24_41C
    maxAge: 30 * 24 * 60 * 60,
  },

  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.adminAccountId = user.id;

        const remember =
          "rememberMe" in user && user.rememberMe === true;

        const durationSeconds = remember
          ? 30 * 24 * 60 * 60
          : 8 * 60 * 60;

        token.biolaneExpiresAt =
          Date.now() + durationSeconds * 1000;
      }

      if (typeof token.biolaneExpiresAt !== "number") {
        token.biolaneExpiresAt =
          Date.now() + 8 * 60 * 60 * 1000;
      }

      const expiresAt = token.biolaneExpiresAt;

      if (
        typeof expiresAt !== "number" ||
        Date.now() >= expiresAt
      ) {
        return null;
      }

      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.id =
          typeof token.adminAccountId === "string"
            ? token.adminAccountId
            : "";
      }
      return session;
    },
  },
  providers: [
    Credentials({
      credentials: {
        email: { label: "E-mail", type: "email" },
        password: { label: "Mot de passe", type: "password" },
        rememberMe: { label: "Se souvenir de moi", type: "text" },
      },

      async authorize(credentials) {
        const parsed = schema.safeParse(credentials);

        if (!parsed.success) {
          return null;
        }

        const email = parsed.data.email.trim().toLowerCase();
        const ownerEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
        const ownerHash = process.env.ADMIN_PASSWORD_HASH;

        // BIOLANE_PASSWORD_OVERRIDE_V24_40F_D
        // Le compte historique conserve sa priorite.
        if (ownerEmail && email === ownerEmail) {
          // Si la base est indisponible, ne pas revenir
          // silencieusement a l'ancien mot de passe.
          const { getBiolaneAdminPrisma } = await import("@/lib/prisma");

          const ownerProfile = await getBiolaneAdminPrisma()
            .adminProfile.findUnique({
              where: { actorId: "biolane-local-admin" },
              select: { passwordHashOverride: true },
            });

          const effectiveHash =
            ownerProfile?.passwordHashOverride ?? ownerHash;

          if (
            !effectiveHash ||
            !(await compare(parsed.data.password, effectiveHash))
          ) {
            return null;
          }

          return {
            id: "biolane-local-admin",
            email: ownerEmail,
            name: "Administrateur Biolane",
            rememberMe: parsed.data.rememberMe === "true",
          };
        }

        // Verrouille jusqu'a la validation complete du RBAC.
        if (process.env.ADMIN_DB_LOGIN_ENABLED !== "true") {
          return null;
        }

        const { getBiolaneAdminPrisma } = await import("@/lib/prisma");
        const account = await getBiolaneAdminPrisma()
          .adminUser.findUnique({
            where: { email },
            select: {
              id: true,
              email: true,
              name: true,
              passwordHash: true,
              isActive: true,
            },
          });

        if (!account?.isActive) {
          return null;
        }

        const passwordValid = await compare(
          parsed.data.password,
          account.passwordHash
        );

        if (!passwordValid) {
          return null;
        }

        return {
          id: account.id,
          email: account.email,
          name: account.name,
          rememberMe: parsed.data.rememberMe === "true",
        };
      },
    }),
  ],
});
