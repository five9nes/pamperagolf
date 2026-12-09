import { production } from "@/lib/site";

/** Woven → Cut and made → Ships, with finished steps ticked and the current one marked. */
export function ProductionTimeline({ className = "", tone = "light" }: { className?: string; tone?: "light" | "coral" }) {
  const accent = tone === "coral" ? "text-ink" : "text-coral-ink";
  return (
    <ol className={`space-y-3.5 ${className}`}>
      {production.steps.map(({ step, body, state }) => (
        <li
          key={step}
          aria-current={state === "now" ? "step" : undefined}
          className="grid grid-cols-[1.75rem_1fr] text-[13px] leading-relaxed"
        >
          <span aria-hidden className="pt-1">
            {state === "done" ? (
              <span className={`label text-[11px] ${accent}`}>✓</span>
            ) : state === "now" ? (
              <span className="relative mt-1 flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-coral opacity-60 motion-reduce:hidden" />
                <span className={`relative inline-flex size-2 rounded-full ${tone === "coral" ? "bg-ink" : "bg-coral"}`} />
              </span>
            ) : (
              <span className="mt-1 block size-2 rounded-full border border-current opacity-40" />
            )}
          </span>
          <p className={state === "next" ? "opacity-70" : ""}>
            <span className="font-medium">
              {step}
              {state === "now" && <span className="sr-only"> (now)</span>}.
            </span>{" "}
            <span className={tone === "coral" ? "" : "text-muted"}>{body}</span>
          </p>
        </li>
      ))}
    </ol>
  );
}
