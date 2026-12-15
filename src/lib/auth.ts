import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "@/lib/prisma";

// Server authentication is retained only for legacy API compatibility.
// The user-facing application uses a browser-local demo profile instead.
export const auth = betterAuth({
  appName: "MediMind AI",
  baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:3000",
  secret: process.env.BETTER_AUTH_SECRET ?? "medimind-local-demo-only-secret-not-for-production-000000",
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: { enabled: false },
  session: { expiresIn: 60 * 60 * 8, updateAge: 60 * 30, cookieCache: { enabled: false } },
  advanced: { useSecureCookies: process.env.NODE_ENV === "production" }
});
