"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiClient, ApiError, getAuthToken } from "@/lib/api/client";

type ProductImage = {
  url: string;
  position?: number;
};

type Product = {
  id: string;
  name: string;
  description?: string;
  price: number | string;
  category?: string;
  status?: string;
  images?: ProductImage[];
  createdAt?: string;
  advertisementPayments?: Array<{
    id: string;
    amount: number | string;
    currency: string;
    status: string;
    method?: string;
  }>;
};

type ProductListResponse = {
  success?: boolean;
  message?: string;
  data?: {
    products?: Product[];
    pagination?: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
};

const ORANGE = "#FF6115";
const MUTED = "#75685D";

function formatPrice(price: number | string): string {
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

function formatStatus(status?: string): string {
  if (!status) return "Status unavailable";

  return status
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getStatusStyle(status?: string): string {
  switch (status?.toUpperCase()) {
    case "PUBLISHED":
      return "border-emerald-200 bg-emerald-50 text-emerald-800";

    case "PENDING_PAYMENT":
    case "PENDING":
      return "border-amber-200 bg-amber-50 text-amber-800";

    case "DRAFT":
      return "border-slate-200 bg-slate-50 text-slate-700";

    case "REJECTED":
    case "EXPIRED":
    case "CANCELLED":
      return "border-red-200 bg-red-50 text-red-800";

    default:
      return "border-[#E9DED0] bg-[#F8F3EA] text-[#75685D]";
  }
}

function extractProducts(response: ProductListResponse): Product[] {
  if (response.success === false) {
    throw new Error(response.message || "Could not load your listings.");
  }

  return Array.isArray(response.data?.products) ? response.data.products : [];
}

export default function MyProductsPage() {
  const router = useRouter();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState("");

  const loginUrl = `/auth/login?next=${encodeURIComponent("/marketplace/my-products")}`;

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError("");

    // A token must exist before we request the seller's products.
    if (!getAuthToken()) {
      setProducts([]);
      router.replace(loginUrl);
      return;
    }

    try {
      const response = await apiClient<ProductListResponse>(
        "/marketplace/my-products",
      );

      setProducts(extractProducts(response));
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        // The token may exist but no longer be valid.
        setProducts([]);
        router.replace(loginUrl);
        return;
      }

      if (err instanceof ApiError && err.status === 403) {
        setError(
          "Your account does not have permission to view these listings.",
        );
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "We couldn't load your products. Please try again.",
        );
      }
    } finally {
      setLoading(false);
    }
  }, [router, loginUrl]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts, reloadKey]);

  const handleDeleteProduct = async (product: Product) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"? This action cannot be undone.`,
    );

    if (!confirmed) return;

    setDeletingId(product.id);
    setDeleteError("");

    try {
      await apiClient(
        `/marketplace/products/${encodeURIComponent(product.id)}`,
        {
          method: "DELETE",
        },
      );

      setProducts((currentProducts) =>
        currentProducts.filter((item) => item.id !== product.id),
      );
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.replace(
          `/auth/login?next=${encodeURIComponent("/marketplace/my-products")}`,
        );
        return;
      }

      if (err instanceof ApiError && err.status === 403) {
        setDeleteError(
          `You do not have permission to delete "${product.name}".`,
        );
      } else {
        setDeleteError(
          err instanceof Error
            ? err.message
            : "Unable to delete this product. Please try again.",
        );
      }
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <main className="min-h-screen bg-[#FFFCF4] px-4 py-10 text-[#211A15] sm:px-6 sm:py-14">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/marketplace"
          className="text-sm font-medium text-[#75685D] transition hover:text-[#FF6115]"
        >
          ← Back to Marketplace
        </Link>

        <header className="mt-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FF6115]">
              Seller workspace
            </p>

            <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-5xl">
              My Products
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-7 text-[#75685D] sm:text-base">
              Manage your listings and keep track of their current status.
            </p>
          </div>

          <Link
            href="/marketplace/products/new"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF6115] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-[#E94F08]"
          >
            <span aria-hidden="true">+</span>
            List a product
          </Link>
        </header>

        <div className="mt-8 flex items-center justify-between border-b border-[#E9DED0] pb-4">
          <p className="text-sm text-[#75685D]">
            {loading
              ? "Loading your listings..."
              : `${products.length} ${
                  products.length === 1 ? "listing" : "listings"
                }`}
          </p>

          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            disabled={loading}
            className="rounded-lg border border-[#E9DED0] bg-white px-3 py-2 text-sm font-semibold transition hover:border-[#FF6115] disabled:opacity-50"
          >
            Refresh
          </button>
        </div>

        {loading && (
          <div
            role="status"
            className="mt-8 rounded-2xl border border-[#E9DED0] bg-white p-10 text-center"
          >
            <div
              aria-hidden="true"
              className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[#E9DED0] border-t-[#FF6115]"
            />
            <p className="mt-4 text-sm text-[#75685D]">
              Loading your products...
            </p>
          </div>
        )}

        {!loading && error && (
          <section className="mt-8 rounded-2xl border border-red-200 bg-white p-6 sm:p-8">
            <h2 className="font-bold">Unable to load listings</h2>

            <p className="mt-2 text-sm leading-6 text-[#75685D]">{error}</p>

            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="mt-5 rounded-xl bg-[#FF6115] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#E94F08]"
            >
              Try again
            </button>
          </section>
        )}

        {deleteError && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          >
            <div className="flex items-start justify-between gap-3">
              <p>{deleteError}</p>

              <button
                type="button"
                onClick={() => setDeleteError("")}
                aria-label="Dismiss delete error"
                className="font-bold hover:text-red-950"
              >
                ×
              </button>
            </div>
          </div>
        )}

        {!loading && !error && products.length === 0 && (
          <section className="mt-8 rounded-3xl border border-dashed border-[#E9DED0] bg-white px-6 py-14 text-center sm:px-10">
            <div
              aria-hidden="true"
              className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FFF1E8] text-3xl text-[#FF6115]"
            >
              +
            </div>

            <h2 className="mt-5 text-xl font-bold">Your shop starts here</h2>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#75685D]">
              You don't have any listings to display yet. Your products will
              appear here when returned by the backend.
            </p>

            <Link
              href="/marketplace/products/new"
              className="mt-6 inline-flex rounded-xl bg-[#FF6115] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-[#E94F08]"
            >
              Create your first listing
            </Link>
          </section>
        )}

        {!loading && !error && products.length > 0 && (
          <section className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => {
              const sortedImages = [...(product.images ?? [])].sort(
                (a, b) =>
                  (a.position ?? Number.MAX_SAFE_INTEGER) -
                  (b.position ?? Number.MAX_SAFE_INTEGER),
              );

              const image = sortedImages[0]?.url;

              const editUrl = `/marketplace/products/${encodeURIComponent(product.id)}/edit`;

              const detailsUrl = `/marketplace/products/${encodeURIComponent(product.id)}`;

              return (
                <article
                  key={product.id}
                  className="overflow-hidden rounded-2xl border border-[#E9DED0] bg-white transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <Link href={detailsUrl} className="block">
                    <div className="flex h-52 items-center justify-center overflow-hidden bg-[#F8F3EA]">
                      {image ? (
                        <img
                          src={image}
                          alt={product.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="text-sm text-[#75685D]">
                          No product image
                        </span>
                      )}
                    </div>

                    <div className="p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[#75685D]">
                          {product.category?.replace(/_/g, " ") ?? "Product"}
                        </span>

                        <span
                          className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${getStatusStyle(product.status)}`}
                        >
                          {formatStatus(product.status)}
                        </span>
                      </div>

                      <h2 className="mt-3 line-clamp-1 text-lg font-bold">
                        {product.name}
                      </h2>

                      <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-[#75685D]">
                        {product.description || "No description provided."}
                      </p>

                      <p className="mt-4 text-lg font-bold text-[#FF6115]">
                        {formatPrice(product.price)}
                      </p>
                    </div>
                  </Link>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E9DED0] px-5 py-4">
                    <Link
                      href={detailsUrl}
                      className="text-sm font-semibold text-[#211A15] transition hover:text-[#FF6115]"
                    >
                      View details
                    </Link>

                    <div className="flex flex-wrap gap-2">
                      <Link
                        href={editUrl}
                        aria-label={`Edit ${product.name}`}
                        className="inline-flex items-center justify-center rounded-lg border border-[#FF6115] bg-[#FFF1E8] px-4 py-2 text-sm font-bold text-[#C94308] transition hover:bg-[#FFE3D4]"
                      >
                        Edit
                      </Link>

                      <button
                        type="button"
                        onClick={() => void handleDeleteProduct(product)}
                        disabled={deletingId !== null}
                        className="inline-flex items-center justify-center rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-bold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {deletingId === product.id ? "Deleting..." : "Delete"}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}

        <p className="mt-8 text-xs leading-5 text-[#75685D]">
          Product statuses are displayed from the API response. Publication and
          payment confirmation must be verified by the backend.
        </p>
      </div>
    </main>
  );
}
