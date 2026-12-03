"use server";

import { z } from "zod";
import { signIn } from "@/auth";

const schema = z.object({ email: z.email(), next: z.string().startsWith("/").max(200).default("/app") });

export async function sendSignInLink(input: { email: string; next?: string }): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = schema.safeParse({ email: input.email.trim().toLowerCase(), next: input.next || "/app" });
  if (!parsed.success) return { ok: false, error: "Enter a valid email address." };
  // Only same-site paths, never "//host".
  const next = parsed.data.next.startsWith("//") ? "/app" : parsed.data.next;
  await signIn("nodemailer", { email: parsed.data.email, redirect: false, redirectTo: next });
  return { ok: true };
}
