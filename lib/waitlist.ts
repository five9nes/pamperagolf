"use server";

import { createHash } from "node:crypto";
import { notify, writeJson } from "@/lib/monitor";

/*
 * Waitlist for the next run of a design or size that has sold out. Each sign-up is one JSON
 * file in the private Blob store (waitlist/<product>/<hash>.json), so signing up twice just
 * updates the entry. Export: GET /api/waitlist with the CRON_SECRET bearer token.
 */

export type WaitlistEntry = { email: string; product: string; handle: string; size: string; at: string };
export type WaitlistState = { ok: boolean; message: string } | null;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function joinWaitlist(_prev: WaitlistState, form: FormData): Promise<WaitlistState> {
  // Hidden field people never see; bots fill it in.
  if (form.get("company")) return { ok: true, message: "You're on the list." };

  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const product = String(form.get("product") ?? "").slice(0, 80);
  const handle = String(form.get("handle") ?? "").replace(/[^a-z0-9-]/gi, "").slice(0, 80);
  const size = String(form.get("size") ?? "").slice(0, 40);
  if (!EMAIL.test(email) || email.length > 200) return { ok: false, message: "Please enter a valid email address." };
  if (!handle) return { ok: false, message: "Something went wrong. Please try again." };

  const entry: WaitlistEntry = { email, product, handle, size, at: new Date().toISOString() };
  const id = createHash("sha256").update(`${email}|${size}`).digest("hex").slice(0, 16);

  try {
    await writeJson(`waitlist/${handle}/${id}.json`, entry);
  } catch (error) {
    console.error("[waitlist] could not save", error);
    return { ok: false, message: "Something went wrong. Please try again, or email hello@pamperagolf.com." };
  }

  // The push carries no address, only what was asked for, like the order pushes.
  await notify({
    title: `Waitlist · ${product}${size ? ` ${size}` : ""}`,
    message: "Someone joined the waitlist for the next run.",
    priority: 2,
    tags: ["hourglass"],
  }).catch((error) => console.error("[waitlist] notify failed", error));

  return { ok: true, message: "You're on the list. We'll email you before the next run opens." };
}
