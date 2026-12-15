import type { Metadata } from "next";
import Link from "next/link";
import { ApplyDiscount } from "@/components/apply-discount";
import { ProductGrid } from "@/components/product/product-grid";
import { commerce } from "@/lib/commerce";
import { creators as offer, site } from "@/lib/site";

/* Creator landing page, shared privately by link. Not linked or indexed. */
export const metadata: Metadata = {
  title: "For creators",
  description: `${offer.percent}% off Pampera, for the creators we work with.`,
  robots: { index: false, follow: false },
};

export default async function CreatorsPage() {
  const products = await commerce.getCollectionProducts();
  const sorted = [...products.filter((p) => p.availableForSale), ...products.filter((p) => !p.availableForSale)];
  return (
    <>
      {offer.open && <ApplyDiscount code={offer.code} />}
      <section className="container-page pt-14 pb-16 text-center md:pt-24 md:pb-24">
        <p data-reveal="up" className="label text-muted">
          For creators
        </p>
        <h1 data-reveal="lines" className="display mt-5 text-[3.5rem] md:text-[8rem]">
          {offer.open ? "Made to be seen." : "This one has ended."}
        </h1>
        {offer.open ? (
          <>
            <p data-reveal="up" className="mx-auto mt-8 max-w-md text-[15px] leading-relaxed text-muted">
              Every {site.collection.title} cover is woven on a loom and finished by hand, in runs of five. Pick the
              one you&rsquo;d carry and take {offer.percent}% off your order.
            </p>
            <div data-reveal="up" className="mx-auto mt-10 inline-flex flex-col items-center gap-2 rounded-xl bg-tile/60 px-8 py-5">
              <span className="label text-muted">Your code</span>
              <span className="title text-2xl tracking-wide">{offer.code}</span>
              <span className="text-[12px] text-muted">Already in your bag · one per customer</span>
            </div>
            <p data-reveal="up" className="mx-auto mt-6 max-w-sm text-[12px] leading-relaxed text-muted">
              Please keep this link to yourself. Codes can&rsquo;t be combined.{" "}
              <Link href="/shipping" className="underline underline-offset-4">
                Shipping &amp; returns
              </Link>
            </p>
          </>
        ) : (
          <p data-reveal="up" className="mx-auto mt-8 max-w-md text-[15px] leading-relaxed text-muted">
            The creator offer is closed for now. The covers are still here.
          </p>
        )}
      </section>
      <div className="container-page pb-24 md:pb-32">
        <ProductGrid products={sorted} preload={4} />
      </div>
    </>
  );
}
