import { createHmac, timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { after } from "next/server";
import { PRODUCTS_TAG } from "@/lib/commerce/shopify";
import {
  type OrderRecord,
  type ReferralRecord,
  listJson,
  notify,
  nyDate,
  orderPath,
  readJson,
  referralPath,
  usd,
  writeJson,
} from "@/lib/monitor";
import { referralFor, referrals } from "@/lib/site";

/*
 * Shopify webhook target. Point the product, collection and inventory webhooks here
 * (see docs/SHOPIFY_SETUP.md) so a sale or a stock change shows on the site right away
 * instead of waiting for the 5-minute cache to lapse.
 *
 * The "Order creation" webhook also lands here: it sends a push to ntfy and records the
 * order for the daily summary.
 */

type ShopifyOrder = {
  id: number;
  name: string;
  created_at: string;
  total_price: string;
  currency: string;
  line_items: { title: string; variant_title: string | null; quantity: number }[];
  /** Cart attributes; `src` comes from a referral link. */
  note_attributes?: { name: string; value: string }[];
  discount_codes?: { code: string }[];
};

async function handleOrder(order: ShopifyOrder) {
  const at = new Date(order.created_at || Date.now());
  const path = orderPath(nyDate(at), order.id);
  if (await readJson(path)) return; // Shopify retried a webhook we already handled.
  const record: OrderRecord = {
    id: order.id,
    name: order.name,
    total: Number(order.total_price),
    currency: order.currency,
    items: order.line_items.reduce((n, l) => n + l.quantity, 0),
    at: at.toISOString(),
  };
  await writeJson(path, record);
  // No customer details: the ntfy topic is readable by anyone who knows its name.
  await notify({
    title: `New pre-order ${order.name} · ${usd(record.total, record.currency)}`,
    message: order.line_items
      .map((l) => `${l.quantity} × ${l.title}${l.variant_title ? ` (${l.variant_title})` : ""}`)
      .join("\n"),
    priority: 4,
    tags: ["tada"],
    click: adminOrderUrl(order.id),
  });
  await creditReferral(order, record);
}

const adminOrderUrl = (id: number) =>
  `https://admin.shopify.com/store/${(process.env.SHOPIFY_STORE_DOMAIN ?? "").split(".")[0]}/orders/${id}`;

/** Credits the order to whoever's link or creator code brought it in, and tells us at the goal. */
async function creditReferral(order: ShopifyOrder, record: OrderRecord) {
  const codes = (order.discount_codes ?? []).map((d) => d.code);
  const src = referralFor(order.note_attributes?.find((a) => a.name === "src")?.value, codes);
  if (!src) return;
  const entry: ReferralRecord = {
    src,
    order: order.name,
    id: order.id,
    covers: record.items,
    total: record.total,
    currency: record.currency,
    codes,
    at: record.at,
  };
  await writeJson(referralPath(src, order.id), entry);
  const all = await listJson<ReferralRecord>(`referrals/${src}/`);
  // listJson can lag a fresh write; make sure this order is counted once.
  const covers = all.filter((r) => r.id !== order.id).reduce((n, r) => n + r.covers, 0) + entry.covers;
  const before = covers - entry.covers;
  const reached = before < referrals.goal && covers >= referrals.goal;
  await notify({
    title: reached ? `${src} reached ${referrals.goal} covers — free cover earned` : `Referral: ${src}`,
    message: `${order.name} · ${entry.covers} cover${entry.covers === 1 ? "" : "s"} · ${covers} of ${referrals.goal} so far`,
    priority: reached ? 5 : 3,
    tags: [reached ? "trophy" : "link"],
    click: adminOrderUrl(order.id),
  });
}
export async function POST(request: Request) {
  const secret = process.env.SHOPIFY_WEBHOOK_SECRET;
  if (!secret) return new Response("Webhook secret not configured", { status: 500 });

  const body = await request.text();
  const signature = request.headers.get("x-shopify-hmac-sha256") ?? "";
  const expected = createHmac("sha256", secret).update(body, "utf8").digest();
  const received = Buffer.from(signature, "base64");
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
    return new Response("Invalid signature", { status: 401 });
  }

  // Stock counts are shown on product pages, so stale data must not be served.
  revalidateTag(PRODUCTS_TAG, { expire: 0 });

  const topic = request.headers.get("x-shopify-topic");
  if (topic === "orders/create") {
    // Reply to Shopify straight away; the push and record happen after the response.
    after(() => handleOrder(JSON.parse(body) as ShopifyOrder).catch((e) => console.error("[monitor] order", e)));
  }
  return Response.json({ revalidated: true, topic });
}
