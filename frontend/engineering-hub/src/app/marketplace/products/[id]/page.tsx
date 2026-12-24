
"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { apiClient, ApiError } from "@/lib/api/marketplace-client";

type ProductImage = {
  id?: string;
  url: string;
  position?: number;
};

type Product = {
  id: string;
  name: string;
  description: string;
  price: number | string;
  category: string;
  whatsappNumber: string;
  images?: ProductImage[];
};

type ProductResponse = {
  success: boolean;
  data: Product | null;
};

type ContactClickResponse = {
  success: boolean;
  data: {
    productName: string;
    whatsappNumber: string;
  };
};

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

function formatCategory(category: string) {
  return category
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function MarketplaceProductDetailsContent() {
  const params = useParams<{ id: string }>();
  const productId = params.id;
  const [contactingSeller, setContactingSeller] = useState(false);
  const [contactError, setContactError] = useState("");
  const [product, setProduct] = useState<Product | null>(null);
  const [selectedImage, setSelectedImage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);

  const loadProduct = useCallback(async () => {
    setLoading(true);
    setError("");
    setNotFound(false);
    setProduct(null);
    setSelectedImage(0);

    try {
      const response = await apiClient<ProductResponse>(
        `/marketplace/products/${encodeURIComponent(productId)}`,
      );

      if (!response.success || !response.data) {
        setNotFound(true);
        return;
      }

      setProduct(response.data);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setNotFound(true);
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "We couldn't load this product. Please try again.",
        );
      }
    } finally {
      setLoading(false);
    }
  }, [productId]);


  const handleContactSeller = async () => {
    if (!product || !whatsappUrl || contactingSeller) return;

    setContactingSeller(true);
    setContactError("");

    // Open a blank tab immediately to avoid browser popup blocking.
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
        `Hello, I'm interested in "${response.data.productName}" listed on Engineering Hub Marketplace. Is it still available?`,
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
      setContactingSeller(false);
    }
  };


  useEffect(() => {
    // Initial loading is handled by loadProduct.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadProduct();
  }, [loadProduct]);

  const images = [...(product?.images ?? [])]
    .filter((image) => Boolean(image.url))
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));

  const currentImage = images[selectedImage];

  const whatsappNumber = product?.whatsappNumber.replace(/\D/g, "");
  const whatsappUrl =
    product && whatsappNumber
      ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
        `Hello, I'm interested in "${product.name}" listed on Engineering Hub Marketplace. Is it still available?`,
      )}`
      : "";

  return (
    <main className="min-h-screen bg-[#FFFCF4] text-[#211A15]">
      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:px-12">
        <Link
          href="/marketplace"
          className="inline-flex items-center gap-2 text-sm font-bold text-[#716357] transition hover:text-[#E95008]"
        >
          <span aria-hidden="true">←</span>
          Back to marketplace
        </Link>

        {loading ? (
          <div
            className="mt-8 grid gap-8 lg:grid-cols-2"
            aria-label="Loading product details"
            aria-busy="true"
          >
            <div className="aspect-square animate-pulse rounded-3xl bg-[#F0E8DC]" />
            <div className="space-y-5 pt-4">
              <div className="h-5 w-28 animate-pulse rounded bg-[#F0E8DC]" />
              <div className="h-10 w-3/4 animate-pulse rounded bg-[#F0E8DC]" />
              <div className="h-8 w-1/2 animate-pulse rounded bg-[#F0E8DC]" />
              <div className="h-24 animate-pulse rounded bg-[#F0E8DC]" />
              <div className="h-12 w-full animate-pulse rounded-xl bg-[#F0E8DC]" />
            </div>
          </div>
        ) : notFound ? (
          <section className="mx-auto mt-16 max-w-lg rounded-3xl border border-[#E9DED0] bg-white px-6 py-14 text-center">
            <p className="text-xs font-black uppercase tracking-[0.2em] text-[#E95008]">
              Product unavailable
            </p>
            <h1 className="mt-3 text-2xl font-black">
              We couldn&apos;t find this product.
            </h1>
            <p className="mt-3 text-sm leading-6 text-[#716357]">
              It may have been removed or may no longer be publicly available.
            </p>
            <Link
              href="/marketplace"
              className="mt-6 inline-flex min-h-12 items-center justify-center rounded-xl bg-[#FF6115] px-6 font-bold text-white transition hover:bg-[#E95008]"
            >
              Browse products
            </Link>
          </section>
        ) : error ? (
          <section className="mt-8 rounded-2xl border border-red-200 bg-white p-7">
            <h1 className="text-xl font-black text-red-700">
              Product details could not be loaded
            </h1>
            <p className="mt-2 text-sm leading-6 text-[#716357]">{error}</p>
            <button
              type="button"
              onClick={() => void loadProduct()}
              className="mt-5 rounded-xl bg-[#FF6115] px-5 py-3 font-bold text-white transition hover:bg-[#E95008]"
            >
              Try again
            </button>
          </section>
        ) : product ? (
          <div className="mt-8 grid items-start gap-9 lg:grid-cols-2 lg:gap-14">
            <section>
              <div className="relative aspect-square overflow-hidden rounded-3xl border border-[#E9DED0] bg-[#F4EDE3]">
                {currentImage ? (
                  <Image
                    src={currentImage.url}
                    alt={product.name}
                    fill
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    unoptimized
                    className="object-contain"
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center text-[#B49D89]">
                    <span className="text-7xl font-black">M.</span>
                    <span className="mt-3 text-xs font-bold uppercase tracking-[0.2em]">
                      Engineering Hub Marketplace
                    </span>
                  </div>
                )}

                <span className="absolute left-4 top-4 rounded-full bg-[#FFFCF4]/95 px-4 py-2 text-xs font-black uppercase tracking-wider text-[#B9470E]">
                  {formatCategory(product.category)}
                </span>

                {images.length > 1 && (
                  <span className="absolute bottom-4 right-4 rounded-full bg-[#211A15]/80 px-3 py-1.5 text-xs font-bold text-white">
                    {selectedImage + 1} / {images.length}
                  </span>
                )}
              </div>

              {images.length > 1 && (
                <div className="mt-4 flex gap-3 overflow-x-auto pb-2">
                  {images.map((image, index) => (
                    <button
                      key={image.id ?? `${image.url}-${index}`}
                      type="button"
                      onClick={() => setSelectedImage(index)}
                      aria-label={`View product image ${index + 1}`}
                      aria-pressed={selectedImage === index}
                      className={`relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 bg-white transition ${selectedImage === index
                          ? "border-[#FF6115]"
                          : "border-[#E9DED0] hover:border-[#F3B18D]"
                        }`}
                    >
                      <Image
                        src={image.url}
                        alt={`${product.name}, image ${index + 1}`}
                        fill
                        sizes="80px"
                        unoptimized
                        className="object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </section>

            <section className="lg:sticky lg:top-8">
              <p className="text-xs font-black uppercase tracking-[0.22em] text-[#E95008]">
                Engineering Hub Marketplace
              </p>

              <h1 className="mt-4 break-words text-3xl font-black leading-tight tracking-tight sm:text-4xl">
                {product.name}
              </h1>

              <p className="mt-5 text-3xl font-black text-[#E95008]">
                {formatPrice(product.price)}
              </p>

              <div className="my-7 border-t border-[#E9DED0]" />

              <h2 className="text-lg font-black">About this item</h2>
              <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-[#716357]">
                {product.description}
              </p>

              <div className="mt-8 rounded-2xl border border-[#E9DED0] bg-white p-5">
                <p className="text-sm font-bold">Interested in this product?</p>
                <p className="mt-2 text-sm leading-6 text-[#716357]">
                  Contact the seller directly on WhatsApp to ask questions and
                  arrange the purchase.
                </p>


                {whatsappUrl ? (
                  <button
                    type="button"
                    onClick={handleContactSeller}
                    disabled={contactingSeller}
                    className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#FF6115] px-5 py-3 text-center font-bold text-white transition hover:bg-[#E95008] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {contactingSeller
                      ? "Opening WhatsApp..."
                      : "Contact seller on WhatsApp"}
                    {!contactingSeller && (
                      <span aria-hidden="true">↗</span>
                    )}
                  </button>
                ) : (
                  <p className="mt-4 rounded-xl bg-[#FFF0E5] p-3 text-sm text-[#B9470E]">
                    Seller contact details are currently unavailable.
                  </p>
                )}

                {contactError && (
                  <p className="mt-3 text-sm text-red-600" role="alert">
                    {contactError}
                  </p>
                )}


                <p className="mt-3 text-center text-xs leading-5 text-[#8A7A6D]">
                  Confirm the product details with the seller before making any
                  payment.
                </p>
              </div>
            </section>
          </div>
        ) : null}
      </div>
    </main>
  );
}

export default function MarketplaceProductDetailsPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#FFFCF4] px-5 py-8">
          <div className="mx-auto max-w-7xl animate-pulse">
            <div className="h-5 w-40 rounded bg-[#F0E8DC]" />
            <div className="mt-8 grid gap-8 lg:grid-cols-2">
              <div className="aspect-square rounded-3xl bg-[#F0E8DC]" />
              <div className="space-y-5">
                <div className="h-10 w-3/4 rounded bg-[#F0E8DC]" />
                <div className="h-8 w-1/2 rounded bg-[#F0E8DC]" />
                <div className="h-24 rounded bg-[#F0E8DC]" />
              </div>
            </div>
          </div>
        </main>
      }
    >
      <MarketplaceProductDetailsContent />
    </Suspense>
  );
}

