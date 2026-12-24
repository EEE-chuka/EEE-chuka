

"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiClient, ApiError } from "@/lib/api/marketplace-client";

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
    phoneNumber?: string | null;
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

type PaymentStatusResponse = {
  success?: boolean;
  message?: string;
  data?: {
    productId?: string;
    productStatus?: string;
    payment?: {
      id?: string;
      status?: string;
      phoneNumber?: string | null;
      amount?: number | string;
      currency?: string;
    } | null;
  };
};

type PaymentResponse = {
  success?: boolean;
  message?: string;
  data?: {
    message?: string;
    paymentStatus?: string;
    amount?: number | string;
    currency?: string;
  };
};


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

  return Array.isArray(response.data?.products)
    ? response.data.products
    : [];
}

function normalizeKenyanMobile(value: string): string | null {
  const phone = value.replace(/[\s()-]/g, "");

  if (/^0[17]\d{8}$/.test(phone)) {
    return `254${phone.slice(1)}`;
  }

  if (/^\+?254[17]\d{8}$/.test(phone)) {
    return phone.replace(/^\+/, "");
  }

  return null;
}

function getPaymentStatus(response: PaymentStatusResponse): string | null {
  const status = response.data?.payment?.status;

  return typeof status === "string" ? status.toUpperCase() : null;
}

function getProductStatus(response: PaymentStatusResponse): string | null {
  const status = response.data?.productStatus;

  return typeof status === "string" ? status.toUpperCase() : null;
}

function canRetryPayment(status: string | null): boolean {
  return (
    status === null ||
    status === "FAILED" ||
    status === "CANCELLED" ||
    status === "CANCELED" ||
    status === "REJECTED"
  );
}

export default function MyProductsPage() {
  const router = useRouter();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState("");

  const [paymentProduct, setPaymentProduct] = useState<Product | null>(null);
  const [paymentPhone, setPaymentPhone] = useState("");
  const [paymentStatus, setPaymentStatus] = useState<string | null>(null);
  const [paymentMessage, setPaymentMessage] = useState("");
  const [paymentError, setPaymentError] = useState("");
  const [checkingPayment, setCheckingPayment] = useState(false);
  const [retryingPayment, setRetryingPayment] = useState(false);

  const loginUrl = `/auth/login?next=${encodeURIComponent("/marketplace/my-products")}`;

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await apiClient<ProductListResponse>(
        "/marketplace/my-products",
      );

      setProducts(extractProducts(response));
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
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

  // This effect initiates an API request; loadProducts owns the request lifecycle
  // and updates the component state when the request resolves.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    void loadProducts();
  }, [loadProducts, reloadKey]);
  /* eslint-enable react-hooks/set-state-in-effect */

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

      if (paymentProduct?.id === product.id) {
        setPaymentProduct(null);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.replace(loginUrl);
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

  function openPaymentModal(product: Product) {
    const latestPayment = product.advertisementPayments?.[0];

    setPaymentProduct(product);
    setPaymentPhone(latestPayment?.phoneNumber ?? "");
    setPaymentStatus(latestPayment?.status?.toUpperCase() ?? null);
    setPaymentMessage("");
    setPaymentError("");
  }

  function closePaymentModal() {
    if (checkingPayment || retryingPayment) return;

    setPaymentProduct(null);
    setPaymentPhone("");
    setPaymentStatus(null);
    setPaymentMessage("");
    setPaymentError("");
  }

  async function handleCheckPaymentStatus() {
    if (!paymentProduct || checkingPayment) return;

    setCheckingPayment(true);
    setPaymentError("");
    setPaymentMessage("");

    try {
      const response = await apiClient<PaymentStatusResponse>(
        `/marketplace/products/${encodeURIComponent(paymentProduct.id)}/payments/status`,
      );

      if (response.success === false) {
        throw new Error(
          response.message || "Could not check the payment status.",
        );
      }

      const status = getPaymentStatus(response);
      const productStatus = getProductStatus(response);
      const phoneNumber = response.data?.payment?.phoneNumber;

      setPaymentStatus(status);

      if (phoneNumber) {
        setPaymentPhone(phoneNumber);
      }

      setProducts((currentProducts) =>
        currentProducts.map((product) =>
          product.id === paymentProduct.id
            ? {
              ...product,
              status: productStatus ?? product.status,
              advertisementPayments: response.data?.payment
                ? [
                  {
                    id: response.data.payment.id ?? "",
                    amount: response.data.payment.amount ?? 50,
                    currency: response.data.payment.currency ?? "KES",
                    status: status ?? "PENDING",
                    phoneNumber: phoneNumber ?? null,
                  },
                ]
                : product.advertisementPayments,
            }
            : product,
        ),
      );

      if (status === "CONFIRMED") {
        setPaymentMessage(
          "Payment has been confirmed. Your listing is now awaiting review.",
        );
      } else if (
        status === "FAILED" ||
        status === "CANCELLED" ||
        status === "CANCELED" ||
        status === "REJECTED"
      ) {
        setPaymentMessage(
          "The previous payment was not completed. You can now request another M-Pesa prompt.",
        );
      } else if (status === "PENDING") {
        setPaymentMessage(
          "Your previous payment request is still pending. If the M-Pesa prompt is still open, complete it. Otherwise, wait for the payment result before retrying.",
        );
      } else {
        setPaymentMessage(
          "No payment status was returned. Refresh the status before attempting another payment.",
        );
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.replace(loginUrl);
        return;
      }

      setPaymentError(
        err instanceof Error
          ? err.message
          : "Unable to check payment status. Please try again.",
      );
    } finally {
      setCheckingPayment(false);
    }
  }

  async function handleRetryPayment() {
    if (!paymentProduct || retryingPayment) return;

    if (!canRetryPayment(paymentStatus)) {
      setPaymentError(
        "The previous payment has not been marked as failed or cancelled. Check its status before trying again.",
      );
      return;
    }

    const phoneNumber = normalizeKenyanMobile(paymentPhone);

    if (!phoneNumber) {
      setPaymentError(
        "Enter a valid Kenyan mobile number, such as 0712345678 or 254712345678.",
      );
      return;
    }

    setRetryingPayment(true);
    setPaymentError("");
    setPaymentMessage("");

    try {
      const response = await apiClient<PaymentResponse>(
        `/marketplace/products/${encodeURIComponent(paymentProduct.id)}/payments/stk-push`,
        {
          method: "POST",
          body: JSON.stringify({ phoneNumber }),
        },
      );

      if (response.success === false) {
        throw new Error(
          response.message || "The payment request was rejected.",
        );
      }

      setPaymentStatus("PENDING");

      setPaymentMessage(
        response.data?.message ||
        response.message ||
        "M-Pesa payment prompt requested. Check your phone and enter your M-Pesa PIN to complete the payment.",
      );

      setProducts((currentProducts) =>
        currentProducts.map((product) =>
          product.id === paymentProduct.id
            ? {
              ...product,
              advertisementPayments: [
                {
                  id: product.advertisementPayments?.[0]?.id ?? "",
                  amount: response.data?.amount ?? 50,
                  currency: response.data?.currency ?? "KES",
                  status: "PENDING",
                  phoneNumber,
                },
              ],
            }
            : product,
        ),
      );
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.replace(loginUrl);
        return;
      }

      setPaymentError(
        err instanceof Error
          ? err.message
          : "Could not request another M-Pesa payment prompt. Please try again.",
      );
    } finally {
      setRetryingPayment(false);
    }
  }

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
              : `${products.length} ${products.length === 1 ? "listing" : "listings"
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
          <section
            role="status"
            aria-label="Loading your listings"
            className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
          >
            {Array.from({ length: 6 }).map((_, index) => (
              <article
                key={index}
                className="animate-pulse overflow-hidden rounded-2xl border border-[#E9DED0] bg-white"
              >
                <div className="h-52 bg-[#F0EAE0]" />

                <div className="space-y-4 p-5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="h-3 w-20 rounded-full bg-[#E9DED0]" />
                    <div className="h-6 w-24 rounded-full bg-[#F0EAE0]" />
                  </div>

                  <div className="h-5 w-3/4 rounded-md bg-[#E9DED0]" />

                  <div className="space-y-2">
                    <div className="h-3 w-full rounded-full bg-[#F0EAE0]" />
                    <div className="h-3 w-4/5 rounded-full bg-[#F0EAE0]" />
                  </div>

                  <div className="h-6 w-28 rounded-md bg-[#E9DED0]" />
                </div>

                <div className="flex items-center justify-between border-t border-[#E9DED0] px-5 py-4">
                  <div className="h-4 w-24 rounded-full bg-[#F0EAE0]" />
                  <div className="flex gap-2">
                    <div className="h-9 w-16 rounded-lg bg-[#F0EAE0]" />
                    <div className="h-9 w-16 rounded-lg bg-[#F0EAE0]" />
                  </div>
                </div>
              </article>
            ))}
          </section>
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
              You don&apos;t have any listings to display yet. Your products will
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

              const isPendingPayment =
                product.status?.toUpperCase() === "PENDING_PAYMENT";

              return (
                <article
                  key={product.id}
                  className="overflow-hidden rounded-2xl border border-[#E9DED0] bg-white transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <Link href={detailsUrl} className="block">
                    <div className="relative flex h-52 items-center justify-center overflow-hidden bg-[#F8F3EA]">
                      {image ? (
                        <Image
                          src={image}
                          alt={product.name}
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                          unoptimized
                          className="object-cover"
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
                      {isPendingPayment && (
                        <button
                          type="button"
                          onClick={() => openPaymentModal(product)}
                          className="inline-flex items-center justify-center rounded-lg bg-[#FF6115] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#E94F08]"
                        >
                          Pay Again
                        </button>
                      )}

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
          Product statuses are displayed from the API response. Payment
          confirmation is verified by the backend before a listing moves to
          review.
        </p>
      </div>

      {paymentProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              closePaymentModal();
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="retry-payment-title"
            className="my-auto w-full max-w-md rounded-3xl border border-[#E9DED0] bg-[#FFFCF4] p-6 shadow-2xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FF6115]">
                  Marketplace payment
                </p>

                <h2
                  id="retry-payment-title"
                  className="mt-2 text-2xl font-black"
                >
                  Complete your listing payment
                </h2>
              </div>

              <button
                type="button"
                onClick={closePaymentModal}
                disabled={checkingPayment || retryingPayment}
                aria-label="Close payment dialog"
                className="rounded-lg px-3 py-1 text-2xl text-[#75685D] transition hover:bg-[#F0E8DC] disabled:opacity-50"
              >
                ×
              </button>
            </div>

            <div className="mt-5 rounded-2xl border border-[#E9DED0] bg-white p-4">
              <p className="text-sm font-semibold">{paymentProduct.name}</p>
              <p className="mt-1 text-sm text-[#75685D]">
                Listing fee:{" "}
                <strong className="text-[#FF6115]">KES 50</strong>
              </p>
            </div>

            <div className="mt-5">
              <p className="text-sm leading-6 text-[#75685D]">
                First check the previous payment attempt. If it failed or was
                cancelled, you can request another M-Pesa prompt for this same
                listing.
              </p>
            </div>

            {paymentStatus && (
              <div className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-[#E9DED0] bg-white p-3">
                <span className="text-sm text-[#75685D]">
                  Previous payment
                </span>

                <span
                  className={`rounded-full border px-3 py-1 text-xs font-bold ${paymentStatus === "CONFIRMED"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : paymentStatus === "FAILED" ||
                      paymentStatus === "CANCELLED" ||
                      paymentStatus === "CANCELED"
                      ? "border-red-200 bg-red-50 text-red-800"
                      : "border-amber-200 bg-amber-50 text-amber-800"
                    }`}
                >
                  {formatStatus(paymentStatus)}
                </span>
              </div>
            )}

            {paymentMessage && (
              <div
                role="status"
                className="mt-4 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm leading-6 text-blue-900"
              >
                {paymentMessage}
              </div>
            )}

            {paymentError && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-800"
              >
                {paymentError}
              </div>
            )}

            <button
              type="button"
              onClick={() => void handleCheckPaymentStatus()}
              disabled={checkingPayment || retryingPayment}
              className="mt-5 flex min-h-12 w-full items-center justify-center rounded-xl border border-[#E9DED0] bg-white px-5 py-3 text-sm font-bold text-[#211A15] transition hover:border-[#FF6115] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {checkingPayment ? "Checking payment..." : "Check payment status"}
            </button>

            {canRetryPayment(paymentStatus) ? (
              <>
                <div className="mt-5">
                  <label
                    htmlFor="retry-payment-phone"
                    className="mb-2 block text-sm font-bold"
                  >
                    M-Pesa phone number
                  </label>

                  <input
                    id="retry-payment-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={paymentPhone}
                    onChange={(event) => setPaymentPhone(event.target.value)}
                    placeholder="0712345678"
                    disabled={retryingPayment}
                    className="min-h-12 w-full rounded-xl border border-[#E9DED0] bg-white px-4 py-3 text-sm outline-none transition focus:border-[#FF6115] focus:ring-2 focus:ring-[#FF6115]/15 disabled:opacity-60"
                  />

                  <p className="mt-2 text-xs leading-5 text-[#75685D]">
                    Enter the Safaricom number that should receive the STK
                    Push.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void handleRetryPayment()}
                  disabled={retryingPayment || checkingPayment}
                  className="mt-5 flex min-h-12 w-full items-center justify-center rounded-xl bg-[#FF6115] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#E94F08] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {retryingPayment
                    ? "Requesting M-Pesa prompt..."
                    : "Request M-Pesa payment"}
                </button>
              </>
            ) : (
              <div className="mt-5 rounded-xl bg-[#FFF1E8] p-4 text-sm leading-6 text-[#B9470E]">
                {paymentStatus === "CONFIRMED"
                  ? "Your payment is already confirmed. No further payment is required."
                  : "A payment request is still pending. You cannot request another prompt until the previous attempt is marked as failed or cancelled."}
              </div>
            )}

            <button
              type="button"
              onClick={closePaymentModal}
              disabled={checkingPayment || retryingPayment}
              className="mt-4 w-full rounded-xl px-5 py-3 text-sm font-semibold text-[#75685D] transition hover:bg-[#F0E8DC] disabled:opacity-50"
            >
              Close
            </button>
          </section>
        </div>
      )}
    </main>
  );
}
