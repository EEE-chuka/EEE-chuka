
"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api/marketplace-client";

type MarketplaceImage = {
  url: string;
  position?: number;
};

type MarketplaceProduct = {
  id: string;
  name: string;
  description?: string;
  price: number | string;
  category: string;
  whatsappNumber?: string;
  images?: MarketplaceImage[];
};

type MarketplaceResponse = {
  success: boolean;
  data:
  | MarketplaceProduct[]
  | {
    products?: MarketplaceProduct[];
    pagination?: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
};

type ContactClickResponse = {
  success: boolean;
  data: {
    productName: string;
    whatsappNumber: string;
  };
};

function extractProducts(data: MarketplaceResponse["data"]) {
  return Array.isArray(data) ? data : data.products ?? [];
}

function formatPrice(price: number | string) {
  const amount = Number(price);

  if (!Number.isFinite(amount)) return "Price unavailable";

  return new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatCategory(category: string) {
  return category
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function ProductImage({
  product,
}: {
  product: MarketplaceProduct;
}) {
  const image = product.images
    ?.slice()
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))[0]?.url;

  const initials = product.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

  return (
    <div className="relative flex h-48 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[#EEF0FF] via-[#F5F8FC] to-[#E8F7FF]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage:
            "linear-gradient(#29258F 1px, transparent 1px), linear-gradient(90deg, #29258F 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      />

      {image ? (
        <Image
          src={image}
          alt={product.name}
          fill
          sizes="(max-width: 768px) 280px, 320px"
          unoptimized
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
      ) : (
        <div className="relative flex h-24 w-24 items-center justify-center rounded-2xl bg-white text-2xl font-bold text-[#29258F] shadow-md">
          {initials || "EH"}
        </div>
      )}

      <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-sm backdrop-blur-sm">
        {formatCategory(product.category)}
      </span>
    </div>
  );
}

export function MarketplaceSection() {
  const [products, setProducts] = useState<MarketplaceProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  const [contactingProductId, setContactingProductId] =
    useState<string | null>(null);

  const [contactError, setContactError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchProducts() {
      setLoading(true);
      setError(null);

      try {
        const response = await apiClient<MarketplaceResponse>(
          "/marketplace/products?page=1&limit=12",
        );

        if (!response.success) {
          throw new Error("Unable to load marketplace products.");
        }

        if (!cancelled) {
          setProducts(extractProducts(response.data));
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

    void fetchProducts();

    return () => {
      cancelled = true;
    };
  }, [retry]);

  async function handleBuy(product: MarketplaceProduct) {
    if (!product.whatsappNumber || contactingProductId) return;

    setContactingProductId(product.id);
    setContactError(null);

    // Open the blank tab during the click to avoid popup blocking.
    const contactWindow = window.open("about:blank", "_blank");

    if (contactWindow) {
      contactWindow.opener = null;
    }

    try {
      const response = await apiClient<ContactClickResponse>(
        `/marketplace/products/${encodeURIComponent(product.id)}/contact-click`,
        {
          method: "POST",
        },
      );

      if (!response.success || !response.data?.whatsappNumber) {
        throw new Error("Unable to record your contact request.");
      }

      const number = response.data.whatsappNumber.replace(/\D/g, "");

      const message = encodeURIComponent(
        `Hello, I'm interested in buying "${response.data.productName}" from Engineering Hub. Is it still available?`,
      );

      const destination = `https://wa.me/${number}?text=${message}`;

      if (contactWindow) {
        contactWindow.location.href = destination;
      } else {
        window.location.assign(destination);
      }
    } catch (error) {
      contactWindow?.close();

      setContactError(
        error instanceof Error
          ? error.message
          : "Unable to contact the seller. Please try again.",
      );
    } finally {
      setContactingProductId(null);
    }
  }

  const scrollingProducts =
    products.length > 0 ? [...products, ...products] : [];

  return (
    <section className="overflow-hidden bg-[#172033] py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-6">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-sm font-bold uppercase tracking-[0.22em] text-[#7DD3FC]">
              Engineering Marketplace
            </p>

            <h2 className="mt-4 text-4xl font-bold tracking-tight text-white md:text-5xl">
              Find what you need.
              <br />
              <span className="text-[#6C7EEA]">
                Sell what you build.
              </span>
            </h2>

            <p className="mt-5 max-w-xl text-base leading-7 text-slate-300 md:text-lg md:leading-8">
              Discover engineering equipment, components, projects
              and services from the Engineering Hub community.
            </p>
          </div>

          <Link
            href="/marketplace"
            className="group inline-flex items-center gap-2 self-start text-sm font-semibold text-white transition-colors hover:text-[#7DD3FC] md:self-auto"
          >
            <span>Visit marketplace</span>

            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
              className="transition-transform duration-300 group-hover:translate-x-1"
            >
              <path d="M5 12h14" />
              <path d="m13 6 6 6-6 6" />
            </svg>
          </Link>
        </div>
      </div>

      <div className="relative mt-14">
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-20 bg-gradient-to-r from-[#172033] to-transparent md:w-40" />

        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-20 bg-gradient-to-l from-[#172033] to-transparent md:w-40" />

        {loading ? (
          <div className="flex min-h-64 items-center justify-center px-6 text-center text-slate-300">
            Loading marketplace products...
          </div>
        ) : error ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
            <p className="font-semibold text-white">
              We couldn&apos;t load the marketplace.
            </p>

            <p className="mt-2 text-sm text-slate-400">{error}</p>

            <button
              type="button"
              onClick={() => setRetry((previous) => previous + 1)}
              className="mt-5 rounded-lg bg-[#6C7EEA] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#596BD6]"
            >
              Try again
            </button>
          </div>
        ) : products.length === 0 ? (
          <div className="flex min-h-64 items-center justify-center px-6 text-center text-slate-300">
            No products are available yet. Check back soon!
          </div>
        ) : (
          <div className="marketplace-slider">
            <div className="marketplace-track">
              {scrollingProducts.map((product, index) => (
                <article
                  key={`${product.id}-${index}`}
                  className="group relative w-[280px] shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-white p-5 shadow-lg transition-transform duration-300 hover:-translate-y-1 md:w-[320px]"
                >
                  <Link
                    href={`/marketplace/products/${encodeURIComponent(product.id)}`}
                    className="block"
                  >
                    <ProductImage product={product} />

                    <div className="mt-5">
                      <h3 className="text-lg font-bold text-[#172033]">
                        {product.name}
                      </h3>

                      <p className="mt-1 line-clamp-2 min-h-8 text-xs text-slate-500">
                        {product.description ||
                          "Available on Engineering Hub"}
                      </p>
                    </div>
                  </Link>

                  <div className="mt-5 flex items-center justify-between gap-4">
                    <span className="text-lg font-bold text-[#29258F]">
                      {formatPrice(product.price)}
                    </span>

                    {product.whatsappNumber ? (
                      <button
                        type="button"
                        onClick={() => handleBuy(product)}
                        disabled={contactingProductId !== null}
                        className="rounded-lg bg-[#29258F] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#201d72] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {contactingProductId === product.id
                          ? "Opening..."
                          : "Buy"}
                      </button>
                    ) : (
                      <Link
                        href={`/marketplace/products/${encodeURIComponent(product.id)}`}
                        className="rounded-lg bg-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600"
                      >
                        View item
                      </Link>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </div>

      {contactError && (
        <p
          className="mx-auto mt-4 max-w-7xl px-6 text-center text-sm text-red-300"
          role="alert"
        >
          {contactError}
        </p>
      )}

      <div className="mx-auto mt-12 max-w-7xl px-6">
        <div className="flex flex-col justify-between gap-5 rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm sm:flex-row sm:items-center md:p-7">
          <div>
            <p className="font-semibold text-white">
              Have something to sell?
            </p>

            <p className="mt-1 text-sm text-slate-400">
              List your equipment, components, projects or services
              on Engineering Hub.
            </p>
          </div>

          <Link
            href="/marketplace/products/new"
            className="inline-flex shrink-0 items-center justify-center rounded-lg bg-[#6C7EEA] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#596BD6]"
          >
            Start selling
          </Link>
        </div>
      </div>
    </section>
  );
}

