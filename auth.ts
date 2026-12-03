import NextAuth from "next-auth";
import Nodemailer from "next-auth/providers/nodemailer";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { createTransport } from "nodemailer";
import { db } from "@/lib/db";
import { accounts, sessions, users, verificationTokens } from "@/lib/db/schema";
import { WIREFRAME, WIREFRAME_AUTH_SECRET } from "@/lib/wireframe";

/**
 * Auth.js with email magic links (no passwords).
 * Without EMAIL_SERVER in development, the sign-in link is printed to the server console.
 */
export const { handlers, auth, signIn, signOut } = NextAuth(() => ({
  adapter: DrizzleAdapter(db(), {
    usersTable: users,
    accountsTable: accounts,
    sessionsTable: sessions,
    verificationTokensTable: verificationTokens,
  }),
  session: { strategy: "database" },
  // A real AUTH_SECRET is required once there's a database; the wireframe falls back to a fixed one.
  secret: process.env.AUTH_SECRET ?? (WIREFRAME ? WIREFRAME_AUTH_SECRET : undefined),
  trustHost: true,
  providers: [
    Nodemailer({
      server: process.env.EMAIL_SERVER || "smtp://localhost:25",
      from: process.env.EMAIL_FROM || "novari <no-reply@localhost>",
      maxAge: 24 * 60 * 60,
      async sendVerificationRequest({ identifier, url, provider }) {
        if (!process.env.EMAIL_SERVER) {
          if (process.env.NODE_ENV === "production" && !process.env.ALLOW_CONSOLE_EMAIL && !WIREFRAME) {
            throw new Error("EMAIL_SERVER is not configured");
          }
          console.log(`\n[magic link] ${identifier}\n${url}\n`);
          return;
        }
        const transport = createTransport(provider.server);
        // Goal-neutral wording: no product or health details in the email.
        await transport.sendMail({
          to: identifier,
          from: provider.from,
          subject: "Your novari sign-in link",
          text: `Confirm your email to save your results and sign in:\n\n${url}\n\nThe link works for 24 hours. If you did not ask for this, ignore this email.`,
          html: `<p style="font-family:sans-serif;font-size:16px;color:#14173A">Confirm your email to save your results and sign in.</p>
<p><a href="${url}" style="display:inline-block;background:#14173A;color:#FFFFFF;padding:14px 20px;border-radius:12px;font-family:sans-serif;font-weight:600;text-decoration:none">Confirm and sign in</a></p>
<p style="font-family:sans-serif;font-size:14px;color:#4B5266">The link works for 24 hours. If you did not ask for this, ignore this email.</p>`,
        });
      },
    }),
  ],
  pages: { verifyRequest: "/signin/check-email" },
}));
