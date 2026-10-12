
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api/client";

type ProductImage = {
  url: string;
  position?: number;
};

type Product = {
  id: string;
  name: string;
  description?: string;
  price: number | string;
  category: string;
  whatsappNumber?: string;
  images?: ProductImage[];
};

type ProductsResponse = {
  success: boolean;
  data: Product[];
};

const categories = [
  { name: "All Products", value: "" },
  { name: "Electronics", value: "ELECTRONICS" },
  { name: "Accessories", value: "ACCESSORIES" },
  { name: "Books", value: "BOOKS" },
  { name: "Merchandise", value: "MERCHANDISE" },
  { name: "Services", value: "SERVICES" },
  { name: "Other", value: "OTHER" },
];

function formatPrice(price: number | string) {
  return new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(Number(price));
}

function formatCategory(category: string) {
  return category
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function whatsappLink(number: string, name: string) {
  const phone = number.replace(/\D/g, "");
  const message = encodeURIComponent(
    `Hello, I'm interested in "${name}" on Engineering Hub Marketplace. Is it available?`,
  );

  return `https://wa.me/${phone}?text=${message}`;
}

function ProductCard({ product }: { product: Product }) {
  const image = product.images
    ?.slice()
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))[0]?.url;

  return (
    <article className="group overflow-hidden rounded-2xl border border-violet-100 bg-white transition-all duration-300 hover:-translate-y-1 hover:border-violet-300 hover:shadow-xl hover:shadow-violet-100/70">
      <div className="relative flex h-56 items-center justify-center overflow-hidden bg-gradient-to-br from-violet-100 via-purple-50 to-indigo-100">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image}
            alt={product.name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-24 w-24 items-center justify-center rounded-3xl border border-white bg-white/80 text-3xl font-bold text-violet-700 shadow-lg">
            {product.name
              .split(/\s+/)
              .filter(Boolean)
              .slice(0, 2)
              .map((word) => word[0])
              .join("")
              .toUpperCase()}
          </div>
        )}

        <span className="absolute left-3 top-3 rounded-full border border-white/70 bg-white/90 px-3 py-1.5 text-xs font-semibold text-violet-800 backdrop-blur">
          {formatCategory(product.category)}
        </span>
      </div>

      <div className="p-5">
        <h3 className="line-clamp-1 text-lg font-bold text-slate-900">
          {product.name}
        </h3>

        <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-slate-500">
          {product.description || "Discover this listing on Engineering Hub."}
        </p>

        <div className="mt-5 flex items-center justify-between gap-3">
          <span className="text-lg font-extrabold text-violet-800">
            {formatPrice(product.price)}
          </span>

          {product.whatsappNumber ? (
            <a
              href={whatsappLink(product.whatsappNumber, product.name)}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl bg-violet-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-violet-800"
            >
              Buy now
            </a>
          ) : (
            <span className="rounded-xl bg-violet-50 px-3 py-2.5 text-xs font-semibold text-violet-500">
              Contact seller
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

export default function MarketplacePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadProducts() {
      setLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams({
          page: "1",
          limit: "50",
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

        if (!response.success) {
          throw new Error("Unable to retrieve marketplace products.");
        }

        if (!cancelled) {
          setProducts(
            Array.isArray(response.data) ? response.data : [],
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong while loading products.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadProducts();

    return () => {
      cancelled = true;
    };
  }, [search, category, retry]);

  return (
    <main className="min-h-screen bg-[#FAF9FF]">
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-[#1D1235]">
        <div className="pointer-events-none absolute -right-24 -top-32 h-96 w-96 rounded-full bg-violet-600/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 left-1/4 h-96 w-96 rounded-full bg-fuchsia-600/20 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-6 py-16 md:py-24 lg:py-28">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-violet-300/10 px-4 py-2 text-sm font-medium text-violet-200">
              <span className="h-2 w-2 rounded-full bg-violet-400" />
              Engineering Hub Marketplace
            </div>

            <h1 className="mt-7 text-4xl font-black leading-tight tracking-tight text-white sm:text-5xl md:text-7xl">
              Your next big idea
              <span className="block bg-gradient-to-r from-violet-300 via-fuchsia-300 to-indigo-300 bg-clip-text text-transparent">
                starts here.
              </span>
            </h1>

            <p className="mt-6 max-w-2xl text-base leading-8 text-violet-100/75 md:text-lg">
              Discover engineering tools, electronic components, books,
              projects and services from your community. Find what you need.
              Share what you create.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <a
                href="#products"
                className="rounded-xl bg-violet-500 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-violet-950/30 transition hover:bg-violet-400"
              >
                Explore products
              </a>

              <Link
                href="/marketplace/sell"
                className="rounded-xl border border-violet-200/25 bg-white/5 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-white/10"
              >
                Start selling
              </Link>
            </div>

            <div className="mt-10 flex flex-wrap gap-x-7 gap-y-3 text-sm text-violet-200/75">
              <span>Engineering essentials</span>
              <span>Student creators</span>
              <span>Direct seller contact</span>
            </div>
          </div>
        </div>
      </section>

      {/* Marketplace content */}
      <section id="products" className="mx-auto max-w-7xl px-6 py-14 md:py-20">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-violet-700">
              Explore the collection
            </p>

            <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-900 md:text-4xl">
              Marketplace products
            </h2>

            <p className="mt-3 max-w-xl leading-7 text-slate-600">
              Find the tools and resources to bring your next engineering
              project to life.
            </p>
          </div>

          <Link
            href="/marketplace/sell"
            className="inline-flex items-center justify-center rounded-xl bg-violet-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-violet-800"
          >
            + List a product
          </Link>
        </div>

        {/* Search */}
        <div className="mt-9">
          <label htmlFor="marketplace-search" className="sr-only">
            Search marketplace products
          </label>

          <div className="flex items-center gap-3 rounded-2xl border border-violet-100 bg-white px-4 shadow-sm transition focus-within:border-violet-400 focus-within:ring-4 focus-within:ring-violet-100">
            <svg
              width="21"
              height="21"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="shrink-0 text-violet-500"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-4-4" />
            </svg>

            <input
              id="marketplace-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search Arduino boards, tools, books..."
              className="w-full bg-transparent py-4 text-sm text-slate-800 outline-none placeholder:text-slate-400"
            />
          </div>
        </div>

        {/* Categories */}
        <div className="mt-6 flex gap-2 overflow-x-auto pb-3">
          {categories.map((item) => {
            const active = category === item.value;

            return (
              <button
                key={item.value || "all"}
                type="button"
                onClick={() => setCategory(item.value)}
                className={`shrink-0 rounded-full px-5 py-2.5 text-sm font-semibold transition ${
                  active
                    ? "bg-violet-700 text-white shadow-md shadow-violet-200"
                    : "border border-violet-100 bg-white text-slate-600 hover:border-violet-300 hover:text-violet-700"
                }`}
              >
                {item.name}
              </button>
            );
          })}
        </div>

        {/* Results */}
        <div className="mt-8 flex items-center justify-between gap-4">
          <p className="text-sm text-slate-500">
            {loading
              ? "Loading products..."
              : `${products.length} ${products.length === 1 ? "product" : "products"} found`}
          </p>

          <span className="text-xs font-medium text-violet-700">
            Engineering Hub
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-6 pt-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <div
                key={index}
                className="animate-pulse overflow-hidden rounded-2xl border border-violet-100 bg-white p-4"
              >
                <div className="h-52 rounded-xl bg-violet-100" />
                <div className="mt-5 h-5 w-3/4 rounded bg-violet-100" />
                <div className="mt-3 h-4 w-full rounded bg-slate-100" />
                <div className="mt-6 h-10 rounded-lg bg-violet-100" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="mt-8 rounded-2xl border border-red-100 bg-white p-10 text-center">
            <h3 className="text-lg font-bold text-slate-900">
              We couldn&apos;t load the products.
            </h3>

            <p className="mt-2 text-sm text-slate-500">{error}</p>

            <button
              type="button"
              onClick={() => setRetry((value) => value + 1)}
              className="mt-5 rounded-xl bg-violet-700 px-5 py-3 text-sm font-bold text-white hover:bg-violet-800"
            >
              Try again
            </button>
          </div>
        ) : products.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-violet-200 bg-white px-6 py-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
              <svg
                width="30"
                height="30"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                aria-hidden="true"
              >
                <path d="M6 7h12l1 13H5L6 7Z" />
                <path d="M9 7a3 3 0 0 1 6 0" />
              </svg>
            </div>

            <h3 className="mt-5 text-xl font-bold text-slate-900">
              No products found
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Try a different search or category, or check back later.
            </p>

            <button
              type="button"
              onClick={() => {
                setSearch("");
                setCategory("");
              }}
              className="mt-5 font-semibold text-violet-700 hover:text-violet-900"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Seller CTA */}
      <section className="mx-auto max-w-7xl px-6 pb-16 md:pb-24">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-violet-800 via-violet-700 to-indigo-800 px-6 py-10 md:px-12 md:py-14">
          <div className="pointer-events-none absolute -right-12 -top-24 h-64 w-64 rounded-full bg-fuchsia-400/20 blur-3xl" />

          <div className="relative flex flex-col justify-between gap-8 md:flex-row md:items-center">
            <div className="max-w-2xl">
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-violet-200">
                Your turn to create
              </p>

              <h2 className="mt-3 text-3xl font-black text-white md:text-4xl">
                Got something worth sharing?
              </h2>

              <p className="mt-4 leading-7 text-violet-100/80">
                Turn your engineering equipment, projects, and services into
                opportunities. Let the Engineering Hub community discover
                what you have to offer.
              </p>
            </div>

            <Link
              href="/marketplace/sell"
              className="inline-flex shrink-0 items-center justify-center rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-violet-800 transition hover:bg-violet-50"
            >
              Start selling
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
