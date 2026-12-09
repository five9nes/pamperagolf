"use client";

import { track } from "@vercel/analytics";
import { useActionState, useId } from "react";
import { joinWaitlist } from "@/lib/waitlist";

/** Email sign-up for the next run of a sold-out design or size. */
export function Waitlist({ product, handle, size }: { product: string; handle: string; size?: string }) {
  const [state, action, pending] = useActionState(joinWaitlist, null);
  const id = useId();

  if (state?.ok) {
    return (
      <p role="status" className="rounded-xl bg-tile/60 px-5 py-4 text-[13px] leading-relaxed">
        {state.message}
      </p>
    );
  }

  return (
    <form
      action={action}
      onSubmit={() => track("Waitlist", { product, size: size ?? "any" })}
      className="relative rounded-xl bg-tile/60 p-5"
    >
      <p className="label text-[11px]">{size ? `${size} — sold out` : "Sold out"}</p>
      <p className="mt-2 text-[13px] leading-relaxed text-muted">
        Leave your email and we&rsquo;ll write before the next run of {product} opens.
      </p>
      <input type="hidden" name="product" value={product} />
      <input type="hidden" name="handle" value={handle} />
      <input type="hidden" name="size" value={size ?? ""} />
      <div aria-hidden className="absolute -left-[9999px]">
        <input type="text" name="company" tabIndex={-1} autoComplete="off" />
      </div>
      <label htmlFor={id} className="sr-only">
        Email address
      </label>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input
          id={id}
          type="email"
          name="email"
          required
          autoComplete="email"
          placeholder="Email address"
          className="h-12 min-w-0 flex-1 rounded-full border border-line bg-paper px-5 text-[14px] outline-none focus:border-ink"
        />
        <button type="submit" disabled={pending} className="btn sm:w-auto">
          {pending ? "Joining…" : "Join the waitlist"}
        </button>
      </div>
      {state && !state.ok && (
        <p role="alert" className="mt-3 text-[12px] text-coral-ink">
          {state.message}
        </p>
      )}
    </form>
  );
}
