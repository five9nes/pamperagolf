import { isCron, listJson } from "@/lib/monitor";
import type { WaitlistEntry } from "@/lib/waitlist";

export const dynamic = "force-dynamic";

const cell = (value: string) => `"${value.replace(/"/g, '""')}"`;

/** Waitlist as CSV, oldest first. curl -H "Authorization: Bearer $CRON_SECRET" …/api/waitlist */
export async function GET(request: Request) {
  if (!isCron(request)) return new Response("Unauthorized", { status: 401 });
  const entries = (await listJson<WaitlistEntry>("waitlist/")).sort((a, b) => a.at.localeCompare(b.at));
  const rows = [
    ["email", "product", "size", "joined"],
    ...entries.map((e) => [e.email, e.product, e.size, e.at]),
  ];
  return new Response(rows.map((r) => r.map(cell).join(",")).join("\n") + "\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="pampera-waitlist.csv"',
      "Cache-Control": "no-store",
    },
  });
}
