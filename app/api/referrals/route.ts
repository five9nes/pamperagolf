import { type ReferralRecord, isCron, listJson } from "@/lib/monitor";
import { referrals } from "@/lib/site";

export const dynamic = "force-dynamic";

const cell = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`;

/**
 * Referral tally as CSV, one row per link, most covers first.
 * curl -H "Authorization: Bearer $CRON_SECRET" …/api/referrals
 * Add ?orders=1 for one row per order instead (to check refunds before handing out a cover).
 */
export async function GET(request: Request) {
  if (!isCron(request)) return new Response("Unauthorized", { status: 401 });
  const entries = (await listJson<ReferralRecord>("referrals/")).sort((a, b) => a.at.localeCompare(b.at));

  let rows: (string | number)[][];
  if (new URL(request.url).searchParams.has("orders")) {
    rows = [
      ["src", "order", "covers", "total", "codes", "at"],
      ...entries.map((e) => [e.src, e.order, e.covers, e.total, e.codes.join(" "), e.at]),
    ];
  } else {
    const bySrc = new Map<string, ReferralRecord[]>();
    for (const e of entries) bySrc.set(e.src, [...(bySrc.get(e.src) ?? []), e]);
    rows = [
      ["src", "creator code", "orders", "covers", "revenue", `reached ${referrals.goal}`, "last order"],
      ...[...bySrc]
        .map(([src, list]) => {
          const covers = list.reduce((n, e) => n + e.covers, 0);
          return [
            src,
            referrals.creators[src] ?? "",
            list.length,
            covers,
            list.reduce((n, e) => n + e.total, 0).toFixed(2),
            covers >= referrals.goal ? "yes" : "no",
            list.at(-1)!.at,
          ];
        })
        .sort((a, b) => Number(b[3]) - Number(a[3])),
    ];
  }
  return new Response(rows.map((r) => r.map(cell).join(",")).join("\n") + "\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="pampera-referrals.csv"',
      "Cache-Control": "no-store",
    },
  });
}
