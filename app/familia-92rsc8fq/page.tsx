import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ApplyDiscount } from "@/components/apply-discount";
import { ProductGrid } from "@/components/product/product-grid";
import { commerce } from "@/lib/commerce";
import { friendsAndFamily as offer, site } from "@/lib/site";

/* Friends & family landing page, shared privately by link. Not linked or indexed. */
export const metadata: Metadata = {
  title: "Friends & family",
  description: `${offer.percent}% off a second cover, for friends and family of Pampera.`,
  robots: { index: false, follow: false },
};

export default async function FriendsAndFamilyPage() {
  // Checked on every visit, so the page closes itself when the window ends.
  await connection();
  const now = Date.now();
  const open = now >= Date.parse(offer.starts) && now <= Date.parse(offer.ends);
  const products = await commerce.getCollectionProducts();
  const sorted = [...products.filter((p) => p.availableForSale), ...products.filter((p) => !p.availableForSale)];
  return (
    <>
      {open && <ApplyDiscount code={offer.code} />}
      <section className="container-page pt-14 pb-16 text-center md:pt-24 md:pb-24">
        <p data-reveal="up" className="label text-muted">
          Friends &amp; family
        </p>
        <h1 data-reveal="lines" className="display mt-5 text-[3.5rem] md:text-[8rem]">
          {open ? "For our people." : "This one has ended."}
        </h1>
        {open ? (
          <>
            <p data-reveal="up" className="mx-auto mt-8 max-w-md text-[15px] leading-relaxed text-muted">
              You&rsquo;ve been with Pampera since before the first loom ran. For five days, pair two covers from{" "}
              {site.collection.title} — a driver and its fairway, or two designs — and take {offer.percent}% off the second.
            </p>
            <div data-reveal="up" className="mx-auto mt-10 inline-flex flex-col items-center gap-2 rounded-xl bg-tile/60 px-8 py-5">
              <span className="label text-muted">Your code</span>
              <span className="title text-2xl tracking-wide">{offer.code}</span>
              <span className="text-[12px] text-muted">Already in your bag · until {offer.endsLabel}</span>
            </div>
            <p data-reveal="up" className="mx-auto mt-6 max-w-sm text-[12px] leading-relaxed text-muted">
              The lower-priced cover is the one discounted. One pair per order. Ends {offer.endsLabel} at 11:59 pm ET. Codes
              can&rsquo;t be combined.{" "}
              <Link href="/shipping" className="underline underline-offset-4">
                Shipping &amp; returns
              </Link>
            </p>
          </>
        ) : (
          <p data-reveal="up" className="mx-auto mt-8 max-w-md text-[15px] leading-relaxed text-muted">
            The friends &amp; family offer closed on {offer.endsLabel}. The covers are still here.
          </p>
        )}
      </section>
      <div className="container-page pb-24 md:pb-32">
        <ProductGrid products={sorted} preload={4} />
      </div>
    </>
  );
}
