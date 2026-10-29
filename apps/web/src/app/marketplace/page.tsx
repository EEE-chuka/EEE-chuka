

"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { apiClient } from "@/lib/api/client";

type ProductImage = {
  url: string;
  position?: number;
};

type Product = {
  id: string;
  name: string;
  description: string;
  price: number | string;
  category: string;
  images?: ProductImage[];
};

type ProductsResponse = {
  success: boolean;
  data:
    | Product[]
    | {
        products?: Product[];
        items?: Product[];
        pagination?: {
          page: number;
          totalPages: number;
          total: number;
        };
      };
};

const categories = [
  { label: "All products", value: "" },
  { label: "Electronics", value: "ELECTRONICS" },
  { label: "Accessories", value: "ACCESSORIES" },
  { label: "Books", value: "BOOKS" },
  { label: "Merchandise", value: "MERCHANDISE" },
  { label: "Services", value: "SERVICES" },
  { label: "Other", value: "OTHER" },
];

function getProductThumbnailUrl(url: string): string {
  if (
    !url.includes("res.cloudinary.com") ||
    !url.includes("/upload/")
  ) {
    return url;
  }

  return url.replace(
    "/upload/",
    "/upload/f_auto,q_auto,w_600,h_600,c_fill,g_auto/",
  );
}

function formatPrice(price: number | string) {
  const amount = Number(price);

  if (!Number.isFinite(amount)) {
    return "Price unavailable";
  }

  return new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 2,
  }).format(amount);
}

export default function MarketplaceHomePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: "1",
        limit: "12",
      });

      if (search.trim()) {
        params.set("search", search.trim());
      }

      if (category) {
        params.set("category", category);
      }

      const response = await apiClient<ProductsResponse>(
        `/marketplace/products?${params.toString()}`,
      );

      const data = response.data;

      setProducts(
        Array.isArray(data)
          ? data
          : "products" in data && Array.isArray(data.products)
            ? data.products
            : "items" in data && Array.isArray(data.items)
              ? data.items
              : [],
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "We couldn't load products. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, [search, category]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  return (
    <main className="min-h-screen bg-[#FFFCF4] text-[#211A15]">
      {/* Compact mobile header */}
      <header className="sticky top-0 z-30 border-b border-[#E9DED0] bg-[#FFFCF4]/95 px-4 py-3 backdrop-blur sm:hidden">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[#C94308]">
              Engineering Hub
            </p>
            <h1 className="truncate text-base font-black leading-tight">
              Marketplace
            </h1>
          </div>

          <Link
            href="/marketplace/products/new"
            className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-xl bg-[#FF6115] px-4 text-sm font-extrabold text-white transition hover:bg-[#E95008] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF6115]/30"
          >
            + Sell
          </Link>
        </div>
      </header>

      {/* Desktop hero: hidden on mobile */}
      <section className="relative isolate hidden overflow-hidden border-b border-[#E9DED0] sm:block">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 -z-10 h-96 w-96 rounded-full bg-[#FF6115]/15 blur-3xl"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-40 left-1/3 -z-10 h-80 w-80 rounded-full bg-[#FFB27F]/20 blur-3xl"
        />

        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:px-12 lg:py-28">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#F3B18D] bg-white/80 px-4 py-2 text-xs font-black uppercase tracking-[0.16em] text-[#C94308]">
              <span className="h-2 w-2 rounded-full bg-[#FF6115]" />
              Engineering Hub Marketplace
            </div>

            <h2 className="mt-7 max-w-3xl text-4xl font-black leading-[1.06] tracking-tight sm:text-6xl lg:text-7xl">
              Find what you need.
              <span className="mt-2 block text-[#FF6115]">
                Sell what you don&apos;t.
              </span>
            </h2>

            <p className="mt-6 max-w-xl text-base leading-7 text-[#716357] sm:text-lg sm:leading-8">
              Discover products, useful services, and great deals from your
              campus community. Your next find could be right here.
            </p>

            <div className="mt-9 flex flex-wrap gap-3">
              <a
                href="#products"
                className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#FF6115] px-6 font-extrabold text-white shadow-lg shadow-[#FF6115]/20 transition hover:-translate-y-0.5 hover:bg-[#E95008] hover:shadow-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF6115]/30"
              >
                Explore products <span className="ml-2">→</span>
              </a>

              <Link
                href="/marketplace/products/new"
                className="inline-flex min-h-12 items-center justify-center rounded-xl border-2 border-[#211A15] bg-white px-6 font-extrabold transition hover:border-[#FF6115] hover:text-[#E95008] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF6115]/20"
              >
                + Sell an item
              </Link>
            </div>
          </div>

          <div className="relative hidden lg:block">
            <div className="absolute -right-3 -top-3 h-full w-full rounded-[2rem] bg-[#FF6115]/10" />

            <div className="relative overflow-hidden rounded-[2rem] border border-[#F3B18D] bg-white p-8 shadow-2xl shadow-[#5A321A]/10">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-black uppercase tracking-[0.18em] text-[#E95008]">
                    Campus finds
                  </p>

                  <h3 className="mt-3 text-3xl font-black leading-tight">
                    Good finds.
                    <span className="block">Good connections.</span>
                  </h3>
                </div>

                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[#FF6115] text-2xl font-black text-white">
                  EH
                </span>
              </div>

              <div className="mt-8 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-[#FFF0E5] p-5">
                  <span className="text-2xl">01</span>
                  <p className="mt-3 font-extrabold">Discover</p>
                  <p className="mt-1 text-sm leading-5 text-[#716357]">
                    Browse products and services.
                  </p>
                </div>

                <div className="rounded-2xl bg-[#F5EFE6] p-5">
                  <span className="text-2xl">02</span>
                  <p className="mt-3 font-extrabold">Connect</p>
                  <p className="mt-1 text-sm leading-5 text-[#716357]">
                    Find what works for you.
                  </p>
                </div>
              </div>

              <div className="mt-5 flex items-center gap-3 border-t border-[#E9DED0] pt-5">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-[#211A15] text-lg text-white">
                  ↗
                </span>

                <p className="text-sm font-bold text-[#716357]">
                  Your campus community, all in one place.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Product discovery */}
      <section
        id="products"
        className="mx-auto max-w-7xl px-4 pb-10 pt-4 sm:px-8 sm:py-16 lg:px-12"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
          {/* Intro text is hidden on mobile so search appears first */}
          <div className="hidden sm:block">
            <p className="text-xs font-black uppercase tracking-[0.2em] text-[#E95008]">
              The marketplace
            </p>

            <h2 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">
              Discover products<span className="text-[#FF6115]">.</span>
            </h2>

            <p className="mt-3 text-sm leading-6 text-[#716357] sm:text-base">
              Explore what the community has available.
            </p>
          </div>

          <div className="w-full sm:max-w-md">
            <label
              htmlFor="product-search"
              className="mb-2 block text-sm font-extrabold"
            >
              Search products
            </label>

            <div className="relative">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg text-[#8D7B6D]"
              >
                ⌕
              </span>

              <input
                id="product-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Try electronics, books..."
                className="min-h-12 w-full rounded-xl border-2 border-[#E9DED0] bg-white pl-11 pr-4 font-medium outline-none transition placeholder:text-[#A09285] focus:border-[#FF6115] focus:ring-4 focus:ring-[#FF6115]/10 sm:min-h-14 sm:rounded-2xl"
              />
            </div>
          </div>
        </div>

        {/* Category filters */}
        <div
          className="mt-4 flex gap-2 overflow-x-auto pb-2 sm:mt-8 sm:pb-3"
          aria-label="Filter products by category"
        >
          {categories.map((item) => {
            const selected = category === item.value;

            return (
              <button
                key={item.value || "all"}
                type="button"
                aria-pressed={selected}
                onClick={() => setCategory(item.value)}
                className={`shrink-0 rounded-full border-2 px-4 py-2 text-xs font-extrabold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF6115]/20 sm:px-5 sm:py-2.5 sm:text-sm ${
                  selected
                    ? "border-[#211A15] bg-[#211A15] text-white shadow-md"
                    : "border-[#E9DED0] bg-white text-[#65584E] hover:border-[#FF6115] hover:text-[#C94308]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Loading state */}
        {loading ? (
          <div
            className="grid grid-cols-2 gap-3 pt-4 sm:gap-5 sm:pt-8 lg:grid-cols-3 xl:grid-cols-4"
            aria-label="Loading products"
            aria-busy="true"
          >
            {Array.from({ length: 8 }).map((_, index) => (
              <div
                key={index}
                className="animate-pulse overflow-hidden rounded-2xl border border-[#E9DED0] bg-white sm:rounded-3xl"
              >
                <div className="aspect-square bg-[#F0E8DC]" />

                <div className="space-y-3 p-3 sm:space-y-4 sm:p-5">
                  <div className="h-3 w-1/3 rounded-full bg-[#F0E8DC]" />
                  <div className="h-5 w-3/4 rounded-full bg-[#F0E8DC]" />
                  <div className="h-4 w-full rounded-full bg-[#F0E8DC]" />
                  <div className="h-6 w-1/2 rounded-full bg-[#F0E8DC]" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          /* Error state */
          <div
            role="alert"
            className="mt-5 rounded-3xl border-2 border-red-200 bg-white p-6 sm:mt-8 sm:p-10"
          >
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-red-50 text-xl font-black text-red-700">
              !
            </div>

            <h3 className="mt-4 text-xl font-black text-red-700">
              Products could not be loaded
            </h3>

            <p className="mt-2 text-sm leading-6 text-[#716357]">{error}</p>

            <button
              type="button"
              onClick={() => void loadProducts()}
              className="mt-5 rounded-xl bg-[#FF6115] px-5 py-3 font-extrabold text-white transition hover:bg-[#E95008] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF6115]/30"
            >
              Try again
            </button>
          </div>
        ) : products.length === 0 ? (
          /* Empty state */
          <div className="mt-5 rounded-3xl border-2 border-dashed border-[#DCCDBD] bg-white/80 px-5 py-12 text-center sm:mt-8 sm:px-6 sm:py-20">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-[#FFF0E5] text-3xl font-black text-[#FF6115]">
              M.
            </div>

            <h3 className="mt-5 text-2xl font-black">
              Nothing here just yet.
            </h3>

            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[#716357]">
              {search || category
                ? "Try a different search or category to see what is available."
                : "There are no published products to display yet. Be among the first to list something for the campus community."}
            </p>

            {search || category ? (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setCategory("");
                }}
                className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl border-2 border-[#211A15] px-5 font-extrabold transition hover:border-[#FF6115] hover:text-[#E95008]"
              >
                Clear filters
              </button>
            ) : (
              <Link
                href="/marketplace/products/new"
                className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-[#FF6115] px-5 font-extrabold text-white transition hover:bg-[#E95008]"
              >
                + List your first item
              </Link>
            )}
          </div>
        ) : (
          /* Product cards */
          <div className="mt-4 grid grid-cols-2 gap-3 sm:mt-8 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((product) => {
              const image = [...(product.images ?? [])].sort(
                (a, b) => (a.position ?? 0) - (b.position ?? 0),
              )[0];

              return (
                <article
                  key={product.id}
                  className="group relative overflow-hidden rounded-2xl border border-[#E9DED0] bg-white transition duration-300 hover:-translate-y-1.5 hover:border-[#FF9A65] hover:shadow-2xl hover:shadow-[#5A321A]/10 sm:rounded-3xl"
                >
                  <Link
                    href={`/marketplace/products/${product.id}`}
                    className="block rounded-2xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-[#FF6115]/50 sm:rounded-3xl"
                  >
                    <div className="relative aspect-square overflow-hidden bg-[#F4EDE3]">
                      {image?.url ? (
                        <img
                          src={getProductThumbnailUrl(image.url)}
                          alt={product.name}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full flex-col items-center justify-center bg-gradient-to-br from-[#FFF0E5] via-[#F7E8D8] to-[#E9DED0] text-[#B49D89]">
                          <span className="text-4xl font-black tracking-tight sm:text-5xl">
                            M.
                          </span>

                          <span className="mt-2 text-center text-[9px] font-black uppercase tracking-[0.15em] sm:text-[10px] sm:tracking-[0.2em]">
                            Marketplace
                          </span>
                        </div>
                      )}

                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#211A15]/25 to-transparent"
                      />

                      <span className="absolute left-2 top-2 max-w-[calc(100%-1rem)] truncate rounded-lg bg-[#FFFCF4] px-2 py-1.5 text-[9px] font-black uppercase tracking-[0.08em] text-[#B9470E] shadow-sm sm:left-3 sm:top-3 sm:px-3 sm:py-2 sm:text-[10px] sm:tracking-[0.12em]">
                        {product.category.replaceAll("_", " ")}
                      </span>

                      <span className="absolute bottom-2 right-2 rounded-full bg-[#211A15] px-2 py-1.5 text-[9px] font-extrabold uppercase tracking-wide text-white sm:bottom-3 sm:right-3 sm:px-3 sm:text-[10px] sm:tracking-wider">
                        View ↗
                      </span>
                    </div>

                    <div className="p-3 sm:p-5">
                      <h3 className="line-clamp-1 text-sm font-black tracking-tight transition group-hover:text-[#C94308] sm:text-base">
                        {product.name}
                      </h3>

                      <p className="mt-2 line-clamp-2 min-h-10 text-xs leading-5 text-[#716357] sm:text-sm">
                        {product.description}
                      </p>

                      <div className="mt-3 flex items-end justify-between gap-2 border-t border-[#F0E8DC] pt-3 sm:mt-5 sm:gap-3 sm:pt-4">
                        <div className="min-w-0">
                          <p className="text-[9px] font-black uppercase tracking-[0.12em] text-[#8D7B6D] sm:text-[10px] sm:tracking-[0.16em]">
                            Price
                          </p>

                          <p className="mt-1 break-words text-sm font-black leading-tight tracking-tight text-[#E95008] sm:text-lg">
                            {formatPrice(product.price)}
                          </p>
                        </div>

                        <span
                          aria-hidden="true"
                          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#FFF0E5] text-base font-black text-[#E95008] transition group-hover:bg-[#FF6115] group-hover:text-white sm:h-10 sm:w-10 sm:rounded-xl sm:text-lg"
                        >
                          →
                        </span>
                      </div>
                    </div>
                  </Link>
                </article>
              );
            })}
          </div>
        )}

        {!loading && !error && products.length > 0 && (
          <p className="mt-8 text-center text-xs font-medium text-[#8D7B6D]">
            Showing up to 12 products. Use search and categories to narrow your
            results.
          </p>
        )}
      </section>
    </main>
  );
}
