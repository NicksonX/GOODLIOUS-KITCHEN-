"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { hashPassword, verifyPassword } from "@/lib/password";
import { newId } from "@/lib/db/ids";
import {
  createUser,
  deleteAddress as removeAddress,
  ensureOwner,
  findUserByEmail,
  saveAddress as persistAddress,
  updateUserProfile,
  userExists,
} from "@/lib/db/repo/users";
import { safeNext } from "@/lib/safe-next";
import { endSession, getUser, requireUser, startSession } from "@/lib/session";
import { emailWelcome } from "@/lib/email/notify";

export type FormState = { ok: boolean; message?: string; fields?: Record<string, string> } | null;


export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const user = await findUserByEmail(email);
  if (user && !user.passwordHash && user.googleSub) {
    return { ok: false, message: "This account uses Google. Tap “Continue with Google” above." };
  }
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return { ok: false, message: "That email and password don't match. Try again or reset your password." };
  }
  const signedIn = await ensureOwner(user);
  await startSession(signedIn.id);
  redirect(safeNext(form.get("next"), signedIn.role === "owner" ? "/admin" : "/account"));
}

const signUpSchema = z.object({
  name: z.string().trim().min(2, "Tell us your name"),
  email: z.email("Enter a valid email").transform((s) => s.toLowerCase()),
  phone: z.string().trim().regex(/^\+?[\d\s-]{10,16}$/, "Enter a Nigerian phone number, e.g. 0803 123 4567"),
  password: z.string().min(8, "Use at least 8 characters"),
});

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const parsed = signUpSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) fields[String(issue.path[0])] ??= issue.message;
    return { ok: false, message: "Check the highlighted fields.", fields };
  }
  const { name, email, phone, password } = parsed.data;
  if (await userExists(email)) {
    return { ok: false, message: "There's already an account with that email. Sign in instead.", fields: { email: "Already registered" } };
  }
  const created = await createUser({ name, email, phone, role: "customer", passwordHash: hashPassword(password) });
  const user = await ensureOwner(created);
  await startSession(user.id);
  await emailWelcome(user.id);
  redirect(safeNext(form.get("next"), user.role === "owner" ? "/admin" : "/account"));
}


export async function signOut() {
  await endSession();
  redirect("/");
}

const profileSchema = z.object({
  name: z.string().trim().min(2, "Tell us your name"),
  phone: z.string().trim().regex(/^\+?[\d\s-]{10,16}$/, "Enter a valid phone number"),
});

export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireUser();
  const parsed = profileSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  await updateUserProfile(me.id, parsed.data);
  revalidatePath("/account", "layout");
  // First-time setup after Google sign-up: carry on to where they were going.
  if (form.get("next")) redirect(safeNext(form.get("next"), "/account"));
  return { ok: true, message: "Saved" };
}

const addressSchema = z.object({
  label: z.string().trim().min(1).max(30),
  line: z.string().trim().min(6, "Add the street address"),
  landmark: z.string().trim().max(120).optional(),
  lat: z.coerce.number().min(-90).max(90).nullable().optional(),
  lng: z.coerce.number().min(-180).max(180).nullable().optional(),
});

export async function saveAddress(input: z.input<typeof addressSchema>) {
  const me = await getUser();
  if (!me) return { ok: false as const, message: "Sign in to save addresses" };
  const parsed = addressSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, message: parsed.error.issues[0].message };
  const address = { id: newId("a"), ...parsed.data, lat: parsed.data.lat ?? null, lng: parsed.data.lng ?? null };
  await persistAddress(me.id, address);
  revalidatePath("/account", "layout");
  return { ok: true as const, address };
}

export async function deleteAddress(form: FormData) {
  const me = await requireUser();
  const id = String(form.get("id"));
  await removeAddress(me.id, id);
  revalidatePath("/account", "layout");
}
