import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddToCart } from "@/components/product/add-to-cart";
import { Gallery } from "@/components/product/gallery";
import { ProductGrid } from "@/components/product/product-grid";
import { commerce } from "@/lib/commerce";
import { ProductionTimeline } from "@/components/production-timeline";
import { materials, preorder, run, site } from "@/lib/site";

export async function generateStaticParams() {
  const products = await commerce.getCollectionProducts();
  return products.map((p) => ({ handle: p.handle }));
}

export async function generateMetadata({ params }: PageProps<"/products/[handle]">): Promise<Metadata> {
  const product = await commerce.getProduct((await params).handle);
  if (!product) return {};
  const image = product.images[0];
  return {
    title: product.seo.title ?? product.title,
    description: product.seo.description ?? product.description,
    alternates: { canonical: `/products/${product.handle}` },
    openGraph: image ? { images: [{ url: image.url, width: image.width, height: image.height }] } : undefined,
  };
}

export default async function ProductPage({ params }: PageProps<"/products/[handle]">) {
  const product = await commerce.getProduct((await params).handle);
  if (!product) notFound();

  // The next designs in collection order, wrapping round, so each page suggests different covers.
  const collection = await commerce.getCollectionProducts();
  const at = collection.findIndex((p) => p.handle === product.handle);
  const related = [...collection.slice(at + 1), ...collection.slice(0, Math.max(at, 0))].slice(0, 3);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ProductGroup",
    name: product.title,
    description: product.description,
    url: `${site.url}/products/${product.handle}`,
    brand: { "@type": "Brand", name: site.name },
    image: product.images.map((i) => i.url.startsWith("/") ? `${site.url}${i.url}` : i.url),
    variesBy: "https://schema.org/size",
    hasVariant: product.variants.map((v) => ({
      "@type": "Product",
      name: `${product.title} — ${v.title}`,
      size: v.title,
      offers: {
        "@type": "Offer",
        price: v.price.amount,
        priceCurrency: v.price.currencyCode,
        availability: v.availableForSale ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
      },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <div className="lg:container-page lg:pt-4">
        <div className="grid lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-10 xl:grid-cols-[minmax(0,1fr)_26rem]">
          <Gallery images={product.images} title={product.title} />

          <div className="container-page pt-6 lg:sticky lg:top-28 lg:self-start lg:px-0 lg:pt-12 lg:pr-6">
            <nav aria-label="Breadcrumb" className="label mb-5 text-[11px] text-muted">
              <Link href="/shop" className="hover:text-ink">
                {site.collection.title}
              </Link>
              <span className="mx-1.5" aria-hidden>/</span>
              <span aria-current="page">{product.title}</span>
            </nav>
            <span className="chip">
              {!product.availableForSale
                ? run.phase === "in-production"
                  ? "Sold out · Waitlist open"
                  : "Fully reserved"
                : run.phase === "in-production"
                  ? "In production"
                  : site.collection.eyebrow}
            </span>
            <h1 className="display mt-4 text-[2.5rem] sm:text-[3rem]">{product.title}</h1>
            {product.subtitle && <p className="mt-2 text-[14px] text-muted">{product.subtitle}</p>}

            <div className="mt-5">
              <AddToCart title={product.title} handle={product.handle} variants={product.variants} />
            </div>

            {run.phase === "in-production" ? (
              <section aria-labelledby="production-title" className="mt-8 rounded-xl bg-tile/60 p-5">
                <h2 id="production-title" className="label text-[11px]">
                  Where the run stands
                </h2>
                <ProductionTimeline className="mt-4" />
              </section>
            ) : (
              <section aria-labelledby="preorder-title" className="mt-8 rounded-xl bg-tile/60 p-5">
                <h2 id="preorder-title" className="label text-[11px]">
                  How pre-order works
                </h2>
                <ol className="mt-4 space-y-3.5">
                  {preorder.steps.map(([step, body], i) => (
                    <li key={step} className="grid grid-cols-[1.75rem_1fr] text-[13px] leading-relaxed">
                      <span className="label pt-0.5 text-[11px] text-coral-ink tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                      <p>
                        <span className="font-medium">{step}.</span> <span className="text-muted">{body}</span>
                      </p>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            <div
              className="mt-8 space-y-3 text-[13px] leading-relaxed"
              dangerouslySetInnerHTML={{ __html: product.descriptionHtml }}
            />

            <ul className="mt-5 list-disc space-y-1.5 pl-5 text-[13px] leading-relaxed marker:text-muted">
              {materials.map(([term, detail]) => (
                <li key={term}>
                  {term}: {detail}
                </li>
              ))}
            </ul>

            <p className="mt-6 border-t border-line pt-5 text-[13px] leading-relaxed text-muted">
              Each run is five covers — {site.edition.driver} driver and {site.edition.fairway} fairway wood. When
              they&rsquo;re gone, the run is over.{" "}
              <Link href="/shipping" className="text-ink underline underline-offset-4">
                Shipping &amp; returns
              </Link>
            </p>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="container-page mt-20 pb-24 md:mt-32 md:pb-32" aria-labelledby="related-title">
          <div className="flex items-end justify-between gap-4 border-b border-line pb-6">
            <div>
              <p className="label text-muted">{site.collection.title}</p>
              <h2 id="related-title" data-reveal="lines" className="display mt-3 text-[2.5rem] md:text-[4rem]">
                Related <span className="accent">products.</span>
              </h2>
            </div>
            <Link href="/shop" className="link-arrow shrink-0 pb-2">
              Shop all
            </Link>
          </div>
          {/* Two across on mobile, so the third would sit alone. */}
          <ProductGrid products={related} preload={0} className="max-sm:[&>li:nth-child(3)]:hidden" />
        </section>
      )}
    </>
  );
}
